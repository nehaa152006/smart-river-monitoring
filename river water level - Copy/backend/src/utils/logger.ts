import winston from 'winston';
import path from 'path';
import { config } from '../config/env';

// Create logs directory if it doesn't exist
const logDir = path.dirname(config.logging.file);

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level,
      message,
      ...meta,
    });
  })
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    return `${timestamp} [${level}]: ${message} ${metaStr}`;
  })
);

// Create transports
const transports: winston.transport[] = [
  // Console transport for development
  new winston.transports.Console({
    level: config.env === 'development' ? 'debug' : 'info',
    format: config.env === 'development' ? consoleFormat : logFormat,
  }),
];

// Add file transport for production
if (config.env === 'production') {
  transports.push(
    // Error log file
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: logFormat,
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 10,
    }),
    // Combined log file
    new winston.transports.File({
      filename: config.logging.file,
      level: config.logging.level,
      format: logFormat,
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 10,
    })
  );
}

// Create logger instance
export const logger = winston.createLogger({
  level: config.logging.level,
  format: logFormat,
  transports,
  // Don't exit on handled exceptions
  exitOnError: false,
});

// Handle unhandled promise rejections and exceptions
if (config.env === 'production') {
  logger.exceptions.handle(
    new winston.transports.File({
      filename: path.join(logDir, 'exceptions.log'),
      format: logFormat,
    })
  );

  logger.rejections.handle(
    new winston.transports.File({
      filename: path.join(logDir, 'rejections.log'),
      format: logFormat,
    })
  );
}

// Stream for Morgan HTTP logging
export const logStream = {
  write: (message: string) => {
    logger.info(message.trim());
  },
};

// Helper functions for structured logging
export const logApiRequest = (
  method: string,
  url: string,
  statusCode: number,
  responseTime: number,
  userId?: string
) => {
  logger.info('API Request', {
    method,
    url,
    statusCode,
    responseTime: `${responseTime}ms`,
    userId,
  });
};

export const logDatabaseQuery = (
  operation: string,
  collection: string,
  duration: number,
  error?: Error
) => {
  if (error) {
    logger.error('Database Query Error', {
      operation,
      collection,
      duration: `${duration}ms`,
      error: error.message,
      stack: error.stack,
    });
  } else {
    logger.debug('Database Query', {
      operation,
      collection,
      duration: `${duration}ms`,
    });
  }
};

export const logBackgroundJob = (
  jobName: string,
  status: 'started' | 'completed' | 'failed',
  duration?: number,
  error?: Error
) => {
  const logData = {
    jobName,
    status,
    ...(duration && { duration: `${duration}ms` }),
    ...(error && { error: error.message, stack: error.stack }),
  };

  if (status === 'failed') {
    logger.error('Background Job Failed', logData);
  } else {
    logger.info('Background Job', logData);
  }
};

export default logger;