import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/crypto';
import { UserModel } from '../models/postgresql/User';
import { AuthenticatedRequest, ApiResponse } from '../types/api.types';
import { UserRole } from '../types/auth.types';
import { logger } from '../utils/logger';

/**
 * Middleware to authenticate JWT tokens
 */
export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(req);
    
    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Access token is required'
      } as ApiResponse);
      return;
    }

    // Verify token
    const decoded = verifyAccessToken(token);
    
    // Check if user still exists and is active
    const user = await UserModel.findById(decoded.userId);
    if (!user || !user.isActive) {
      res.status(401).json({
        success: false,
        error: 'User not found or inactive'
      } as ApiResponse);
      return;
    }

    // Attach user info to request
    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error: any) {
    logger.error('Authentication error:', error);
    
    let message = 'Invalid or expired token';
    if (error.name === 'TokenExpiredError') {
      message = 'Token has expired';
    } else if (error.name === 'JsonWebTokenError') {
      message = 'Invalid token';
    }

    res.status(401).json({
      success: false,
      error: message
    } as ApiResponse);
  }
};

/**
 * Middleware to authorize based on user roles
 */
export const authorize = (allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required'
      } as ApiResponse);
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: 'Insufficient permissions'
      } as ApiResponse);
      return;
    }

    next();
  };
};

/**
 * Middleware to check if user is admin
 */
export const requireAdmin = authorize(['admin']);

/**
 * Middleware to check if user is admin or operator
 */
export const requireAdminOrOperator = authorize(['admin', 'operator']);

/**
 * Middleware for optional authentication (doesn't fail if no token)
 */
export const optionalAuthenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(req);
    
    if (token) {
      const decoded = verifyAccessToken(token);
      const user = await UserModel.findById(decoded.userId);
      
      if (user && user.isActive) {
        req.user = {
          userId: user.id,
          email: user.email,
          role: user.role
        };
      }
    }

    next();
  } catch (error) {
    // Continue without authentication for optional auth
    next();
  }
};

/**
 * Middleware to check site permissions
 */
export const checkSitePermission = (permission: 'view' | 'edit' | 'delete') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        } as ApiResponse);
        return;
      }

      // Admin has all permissions
      if (req.user.role === 'admin') {
        next();
        return;
      }

      const siteId = req.params.siteId || req.params.id;
      if (!siteId) {
        res.status(400).json({
          success: false,
          error: 'Site ID is required'
        } as ApiResponse);
        return;
      }

      // Check user permissions for this site
      const hasPermission = await checkUserSitePermission(
        req.user.userId,
        siteId,
        permission
      );

      if (!hasPermission) {
        res.status(403).json({
          success: false,
          error: `Insufficient permissions to ${permission} this site`
        } as ApiResponse);
        return;
      }

      next();
    } catch (error) {
      logger.error('Permission check error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to check permissions'
      } as ApiResponse);
    }
  };
};

/**
 * Extract JWT token from Authorization header
 */
const extractTokenFromHeader = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7); // Remove 'Bearer ' prefix
};

/**
 * Check if user has specific permission for a site
 */
const checkUserSitePermission = async (
  userId: string,
  siteId: string,
  permission: 'view' | 'edit' | 'delete'
): Promise<boolean> => {
  try {
    // Import here to avoid circular dependency
    const { executeQuery } = await import('../database/postgresql/connection');
    
    const query = `
      SELECT can_view, can_edit, can_delete
      FROM user_site_permissions
      WHERE user_id = $1 AND site_id = $2
    `;
    
    const result = await executeQuery(query, [userId, siteId]);
    
    if (result.rows.length === 0) {
      // No explicit permissions found - check default role permissions
      const user = await UserModel.findById(userId);
      if (!user) return false;
      
      // Operators have view permissions by default
      if (user.role === 'operator' && permission === 'view') {
        return true;
      }
      
      return false;
    }

    const permissions = result.rows[0];
    switch (permission) {
      case 'view':
        return permissions.can_view;
      case 'edit':
        return permissions.can_edit;
      case 'delete':
        return permissions.can_delete;
      default:
        return false;
    }
  } catch (error) {
    logger.error('Error checking site permission:', error);
    return false;
  }
};