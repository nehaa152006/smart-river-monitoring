import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types/api.types';

/**
 * 404 Not Found middleware
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const response: ApiResponse = {
    success: false,
    error: `Route ${req.method} ${req.originalUrl} not found`,
  };

  res.status(404).json(response);
};