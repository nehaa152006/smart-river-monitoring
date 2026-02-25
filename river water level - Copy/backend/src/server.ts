import app from './app';
import { config } from './config/env';
import { logger } from './utils/logger';
import { initializeDatabases } from './database/postgresql/connection';
import { initializeMongoDB } from './database/mongodb/connection';
import { startBackgroundJobs } from './jobs/scheduler';

/**
 * Start the server
 */
async function startServer() {
  try {
    // Initialize databases
    logger.info('Initializing databases...');
    await initializeDatabases(); // PostgreSQL/Supabase
    await initializeMongoDB(); // MongoDB
    logger.info('Databases initialized successfully');

    // Start background jobs
    if (config.jobs.enabled) {
      logger.info('Starting background jobs...');
      await startBackgroundJobs();
      logger.info('Background jobs started successfully');
    }

    // Start HTTP server
    const server = app.listen(config.port, config.host, () => {
      logger.info(
        `🚀 Server is running on http://${config.host}:${config.port}`
      );
      logger.info(`Environment: ${config.env}`);
      
      if (config.env === 'development') {
        logger.info(`📚 API docs: http://${config.host}:${config.port}/api-docs`);
      }
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);
      
      server.close(async (err) => {
        if (err) {
          logger.error('Error during server shutdown:', err);
          process.exit(1);
        }

        try {
          // Close database connections
          await Promise.all([
            import('./database/postgresql/connection').then(db => db.closeConnections()),
            import('./database/mongodb/connection').then(db => db.closeMongoDB()),
          ]);

          logger.info('Graceful shutdown completed');
          process.exit(0);
        } catch (error) {
          logger.error('Error during graceful shutdown:', error);
          process.exit(1);
        }
      });
    };

    // Handle termination signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();