import { UserModel } from '../models/postgresql/User';
import { 
  LoginRequest, 
  LoginResponse, 
  UserCreateRequest, 
  RefreshTokenRequest 
} from '../types/auth.types';
import { 
  generateAccessToken, 
  generateRefreshToken, 
  verifyRefreshToken,
  getTokenExpirationTime
} from '../utils/crypto';
import { logger } from '../utils/logger';
import { config } from '../config/env';

export class AuthService {
  /**
   * Register a new user
   */
  static async register(userData: UserCreateRequest) {
    try {
      // Check if user already exists
      const existingUser = await UserModel.existsByEmail(userData.email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Create user
      const user = await UserModel.create(userData);
      
      logger.info('User registered successfully', { 
        userId: user.id, 
        email: user.email 
      });

      return {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      };
    } catch (error) {
      logger.error('User registration failed', { error });
      throw error;
    }
  }

  /**
   * Login user
   */
  static async login(loginData: LoginRequest): Promise<LoginResponse> {
    try {
      // Find user with password
      const userWithPassword = await UserModel.findByEmailWithPassword(loginData.email);
      if (!userWithPassword) {
        throw new Error('Invalid credentials');
      }

      // Verify password
      const isPasswordValid = await UserModel.verifyPassword(
        loginData.password, 
        userWithPassword.passwordHash
      );
      
      if (!isPasswordValid) {
        throw new Error('Invalid credentials');
      }

      // Generate tokens
      const tokenPayload = {
        userId: userWithPassword.id,
        email: userWithPassword.email,
        role: userWithPassword.role
      };

      const accessToken = generateAccessToken(tokenPayload);
      const refreshToken = generateRefreshToken(tokenPayload);

      logger.info('User logged in successfully', { 
        userId: userWithPassword.id, 
        email: userWithPassword.email 
      });

      return {
        user: {
          id: userWithPassword.id,
          email: userWithPassword.email,
          firstName: userWithPassword.firstName,
          lastName: userWithPassword.lastName,
          phone: userWithPassword.phone,
          role: userWithPassword.role,
          isActive: userWithPassword.isActive,
          createdAt: userWithPassword.createdAt,
          updatedAt: userWithPassword.updatedAt
        },
        accessToken,
        refreshToken,
        expiresIn: getTokenExpirationTime(config.jwt.expiresIn)
      };
    } catch (error) {
      logger.error('Login failed', { email: loginData.email, error });
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  static async refreshToken(refreshData: RefreshTokenRequest): Promise<LoginResponse> {
    try {
      // Verify refresh token
      const decoded = verifyRefreshToken(refreshData.refreshToken);
      
      // Get current user data
      const user = await UserModel.findById(decoded.userId);
      if (!user || !user.isActive) {
        throw new Error('User not found or inactive');
      }

      // Generate new tokens
      const tokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role
      };

      const accessToken = generateAccessToken(tokenPayload);
      const newRefreshToken = generateRefreshToken(tokenPayload);

      logger.info('Token refreshed successfully', { 
        userId: user.id, 
        email: user.email 
      });

      return {
        user,
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: getTokenExpirationTime(config.jwt.expiresIn)
      };
    } catch (error) {
      logger.error('Token refresh failed', { error });
      throw error;
    }
  }

  /**
   * Change user password
   */
  static async changePassword(
    userId: string, 
    currentPassword: string, 
    newPassword: string
  ): Promise<boolean> {
    try {
      // Get user with password
      const user = await UserModel.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const userWithPassword = await UserModel.findByEmailWithPassword(user.email);
      if (!userWithPassword) {
        throw new Error('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await UserModel.verifyPassword(
        currentPassword, 
        userWithPassword.passwordHash
      );

      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Update password
      const updated = await UserModel.updatePassword(userId, newPassword);
      
      if (updated) {
        logger.info('Password changed successfully', { userId });
      }

      return updated;
    } catch (error) {
      logger.error('Password change failed', { userId, error });
      throw error;
    }
  }

  /**
   * Validate user session
   */
  static async validateSession(userId: string) {
    try {
      const user = await UserModel.findById(userId);
      if (!user || !user.isActive) {
        return null;
      }
      return user;
    } catch (error) {
      logger.error('Session validation failed', { userId, error });
      return null;
    }
  }

  /**
   * Get user profile
   */
  static async getProfile(userId: string) {
    try {
      const user = await UserModel.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      return user;
    } catch (error) {
      logger.error('Get profile failed', { userId, error });
      throw error;
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(userId: string, updateData: {
    firstName?: string;
    lastName?: string;
    phone?: string;
  }) {
    try {
      const updatedUser = await UserModel.update(userId, updateData);
      if (!updatedUser) {
        throw new Error('User not found');
      }

      logger.info('Profile updated successfully', { userId });
      return updatedUser;
    } catch (error) {
      logger.error('Profile update failed', { userId, error });
      throw error;
    }
  }
}