import rateLimit from 'express-rate-limit';
import { config } from '../config/env';
import { logger } from '../utils/logger';

/**
 * General rate limiting for all routes
 */
export const rateLimitMiddleware = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // 15 minutes default
  max: config.security.rateLimitMaxRequests, // 100 requests per window default
  message: {
    success: false,
    error: 'Too many requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.originalUrl,
    });
    
    res.status(429).json({
      success: false,
      error: 'Too many requests, please try again later.',
    });
  },
});

/**
 * Stricter rate limiting for authentication routes
 */
export const authRateLimitMiddleware = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  message: {
    success: false,
    error: 'Too many authentication attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
  handler: (req, res) => {
    logger.warn('Auth rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.originalUrl,
    });
    
    res.status(429).json({
      success: false,
      error: 'Too many authentication attempts, please try again later.',
    });
  },
});

/**
 * Rate limiting for sensor data ingestion
 */
export const sensorDataRateLimitMiddleware = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 1000, // 1000 requests per minute (for high frequency sensor data)
  message: {
    success: false,
    error: 'Sensor data rate limit exceeded.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Use device ID if available, otherwise fall back to IP
    const deviceId = req.body?.deviceId || req.headers['x-device-id'];
    return deviceId || req.ip;
  },
  handler: (req, res) => {
    logger.warn('Sensor data rate limit exceeded', {
      ip: req.ip,
      deviceId: req.body?.deviceId || req.headers['x-device-id'],
      url: req.originalUrl,
    });
    
    res.status(429).json({
      success: false,
      error: 'Sensor data rate limit exceeded.',
    });
  },
});