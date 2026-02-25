import { Response } from 'express';
import { AuthenticatedRequest, ApiResponse } from '../types/api.types';
import { LoginRequest, UserCreateRequest, RefreshTokenRequest } from '../types/auth.types';
import { AuthService } from '../services/auth.service';
import { createApiError } from '../middleware/error-handler.middleware';
import { logger } from '../utils/logger';

export class AuthController {
  /**
   * Register a new user
   */
  static register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userData: UserCreateRequest = req.body;
      
      const user = await AuthService.register(userData);
      
      const response: ApiResponse = {
        success: true,
        message: 'User registered successfully',
        data: user
      };
      
      res.status(201).json(response);
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        throw createApiError('User with this email already exists', 409);
      }
      throw error;
    }
  };
  
  /**
   * Login user
   */
  static login = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const loginData: LoginRequest = req.body;
      
      const loginResponse = await AuthService.login(loginData);
      
      const response: ApiResponse = {
        success: true,
        message: 'Login successful',
        data: loginResponse
      };
      
      res.status(200).json(response);
    } catch (error: any) {
      if (error.message.includes('Invalid credentials')) {
        throw createApiError('Invalid email or password', 401);
      }
      throw error;
    }
  };
  
  /**
   * Refresh access token
   */
  static refreshToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const refreshData: RefreshTokenRequest = req.body;
      
      const tokenResponse = await AuthService.refreshToken(refreshData);
      
      const response: ApiResponse = {
        success: true,
        message: 'Token refreshed successfully',
        data: tokenResponse
      };
      
      res.status(200).json(response);
    } catch (error: any) {
      throw createApiError('Invalid or expired refresh token', 401);
    }
  };
  
  /**
   * Logout user
   */
  static logout = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      // In a stateless JWT system, logout is handled client-side
      // Here we could add token blacklisting if needed
      
      logger.info('User logged out', { userId: req.user?.userId });
      
      const response: ApiResponse = {
        success: true,
        message: 'Logout successful'
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };
  
  /**
   * Get user profile
   */
  static getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        throw createApiError('User not authenticated', 401);
      }
      
      const profile = await AuthService.getProfile(req.user.userId);
      
      const response: ApiResponse = {
        success: true,
        message: 'Profile retrieved successfully',
        data: profile
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };
  
  /**
   * Update user profile
   */
  static updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        throw createApiError('User not authenticated', 401);
      }
      
      const updateData = req.body;
      const updatedProfile = await AuthService.updateProfile(req.user.userId, updateData);
      
      const response: ApiResponse = {
        success: true,
        message: 'Profile updated successfully',
        data: updatedProfile
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };
  
  /**
   * Change user password
   */
  static changePassword = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        throw createApiError('User not authenticated', 401);
      }
      
      const { currentPassword, newPassword } = req.body;
      
      const success = await AuthService.changePassword(
        req.user.userId,
        currentPassword,
        newPassword
      );
      
      if (!success) {
        throw createApiError('Failed to change password', 400);
      }
      
      const response: ApiResponse = {
        success: true,
        message: 'Password changed successfully'
      };
      
      res.status(200).json(response);
    } catch (error: any) {
      if (error.message.includes('incorrect')) {
        throw createApiError('Current password is incorrect', 400);
      }
      throw error;
    }
  };
}
