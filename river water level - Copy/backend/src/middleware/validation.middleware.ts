import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ApiResponse } from '../types/api.types';

/**
 * Middleware to validate request data using Joi schemas
 */
export const validateRequest = (schema: Joi.ObjectSchema, source: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const dataToValidate = req[source];
    
    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false, // Collect all validation errors
      stripUnknown: true, // Remove unknown properties
      convert: true // Convert values to correct types
    });
    
    if (error) {
      const errorDetails: Record<string, string> = {};
      
      error.details.forEach((detail) => {
        const key = detail.path.join('.');
        errorDetails[key] = detail.message;
      });
      
      const response: ApiResponse = {
        success: false,
        error: 'Validation failed',
        errors: errorDetails
      };
      
      res.status(400).json(response);
      return;
    }
    
    // Replace the request data with validated and sanitized data
    req[source] = value;
    next();
  };
};

/**
 * Middleware to validate request body
 */
export const validateBody = (schema: Joi.ObjectSchema) => {
  return validateRequest(schema, 'body');
};

/**
 * Middleware to validate query parameters
 */
export const validateQuery = (schema: Joi.ObjectSchema) => {
  return validateRequest(schema, 'query');
};

/**
 * Middleware to validate URL parameters
 */
export const validateParams = (schema: Joi.ObjectSchema) => {
  return validateRequest(schema, 'params');
};

/**
 * Common parameter validation schemas
 */
export const commonParamSchemas = {
  uuid: Joi.object({
    id: Joi.string().guid({ version: 'uuidv4' }).required().messages({
      'string.guid': 'ID must be a valid UUID',
      'any.required': 'ID is required'
    })
  }),
  
  siteId: Joi.object({
    siteId: Joi.string().guid({ version: 'uuidv4' }).required().messages({
      'string.guid': 'Site ID must be a valid UUID',
      'any.required': 'Site ID is required'
    })
  }),
  
  deviceId: Joi.object({
    deviceId: Joi.string().guid({ version: 'uuidv4' }).required().messages({
      'string.guid': 'Device ID must be a valid UUID',
      'any.required': 'Device ID is required'
    })
  })
};
