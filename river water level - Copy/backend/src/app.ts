import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import 'express-async-errors';

import { config } from './config/env';
import { logger, logStream } from './utils/logger';
import { errorHandler } from './middleware/error-handler.middleware';
import { notFoundHandler } from './middleware/not-found.middleware';
import { rateLimitMiddleware } from './middleware/rate-limit.middleware';

// Import routes
import authRoutes from './routes/auth.routes';
import siteRoutes from './routes/sites.routes';
import deviceRoutes from './routes/devices.routes';
import sensorDataRoutes from './routes/sensor-data.routes';
import alertRoutes from './routes/alerts.routes';
import analyticsRoutes from './routes/analytics.routes';
import userRoutes from './routes/users.routes';

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// CORS configuration
app.use(cors({
  origin: config.env === 'production' 
    ? ['https://yourfrontend.com'] // Replace with actual frontend URL
    : true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// General middleware
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging
if (config.env !== 'test') {
  app.use(morgan(
    config.env === 'production' ? 'combined' : 'dev',
    { stream: logStream }
  ));
}

// Rate limiting
app.use(rateLimitMiddleware);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0',
    environment: config.env,
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/sites', siteRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/sensor-data', sensorDataRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/users', userRoutes);

// API documentation (Swagger)
if (config.env === 'development') {
  const swaggerUi = require('swagger-ui-express');
  const swaggerJsdoc = require('swagger-jsdoc');
  
  const swaggerOptions = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'River Water Level Monitoring API',
        version: '1.0.0',
        description: 'API for smart river water level monitoring system',
      },
      servers: [
        {
          url: `http://${config.host}:${config.port}/api`,
          description: 'Development server',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
    apis: ['./src/routes/*.ts'], // Path to the API files
  };

  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  
  logger.info(`API documentation available at http://${config.host}:${config.port}/api-docs`);
}

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'River Water Level Monitoring API',
    version: '1.0.0',
    status: 'running',
    documentation: config.env === 'development' ? '/api-docs' : null,
  });
});

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;