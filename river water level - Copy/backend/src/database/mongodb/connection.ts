import mongoose, { Connection } from 'mongoose';
import { config } from '../../config/env';
import { logger } from '../../utils/logger';

let mongoConnection: Connection;

/**
 * Initialize MongoDB connection
 */
export const initializeMongoDB = async (): Promise<void> => {
  try {
    // MongoDB connection options
    const options = {
      maxPoolSize: 10, // Maximum number of connections
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      bufferCommands: false, // Disable mongoose buffering
      bufferMaxEntries: 0, // Disable mongoose buffering
    };

    await mongoose.connect(config.database.mongodb.uri, options);
    
    mongoConnection = mongoose.connection;
    
    mongoConnection.on('connected', () => {
      logger.info('MongoDB connected successfully');
    });
    
    mongoConnection.on('error', (error) => {
      logger.error('MongoDB connection error:', error);
    });
    
    mongoConnection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });
    
    mongoConnection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });
    
    // Handle process termination
    process.on('SIGINT', async () => {
      await closeMongoDB();
      process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
      await closeMongoDB();
      process.exit(0);
    });
    
  } catch (error) {
    logger.error('Failed to connect to MongoDB:', error);
    throw error;
  }
};

/**
 * Close MongoDB connection
 */
export const closeMongoDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed');
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error);
  }
};

/**
 * Get MongoDB connection instance
 */
export const getMongoConnection = (): Connection => {
  if (!mongoConnection) {
    throw new Error('MongoDB connection not initialized');
  }
  return mongoConnection;
};

/**
 * Check if MongoDB is connected
 */
export const isMongoConnected = (): boolean => {
  return mongoose.connection.readyState === 1;
};

/**
 * Reconnect to MongoDB
 */
export const reconnectMongoDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    await initializeMongoDB();
  } catch (error) {
    logger.error('Failed to reconnect to MongoDB:', error);
    throw error;
  }
};

export default {
  initialize: initializeMongoDB,
  close: closeMongoDB,
  getConnection: getMongoConnection,
  isConnected: isMongoConnected,
  reconnect: reconnectMongoDB,
};