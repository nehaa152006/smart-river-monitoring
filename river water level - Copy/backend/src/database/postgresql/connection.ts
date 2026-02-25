import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Pool, PoolClient } from 'pg';
import { config } from '../../config/env';
import { logger } from '../../utils/logger';

// Supabase client for auth and realtime features
export let supabase: SupabaseClient;

// PostgreSQL connection pool for direct database operations
export let pgPool: Pool;

/**
 * Initialize Supabase client
 */
export const initializeSupabase = (): void => {
  try {
    supabase = createClient(
      config.database.supabase.url,
      config.database.supabase.serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
    
    logger.info('Supabase client initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize Supabase client:', error);
    throw error;
  }
};

/**
 * Initialize PostgreSQL connection pool
 */
export const initializePostgreSQL = async (): Promise<void> => {
  try {
    // Extract connection details from Supabase URL
    const url = new URL(config.database.supabase.url);
    const host = url.hostname.replace('.supabase.co', '.pooler.supabase.com');
    const database = url.pathname.slice(1) || 'postgres';
    
    pgPool = new Pool({
      host,
      port: 5432,
      database,
      user: 'postgres',
      password: config.database.supabase.serviceRoleKey.split('.')[1], // Extract from JWT
      ssl: {
        rejectUnauthorized: false,
      },
      max: 20, // Maximum number of connections
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    // Test the connection
    const client = await pgPool.connect();
    await client.query('SELECT NOW()');
    client.release();
    
    logger.info('PostgreSQL connection pool initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize PostgreSQL connection:', error);
    throw error;
  }
};

/**
 * Get a PostgreSQL client from the pool
 */
export const getPostgreSQLClient = async (): Promise<PoolClient> => {
  return await pgPool.connect();
};

/**
 * Execute a query with automatic connection management
 */
export const executeQuery = async (
  text: string,
  params?: any[]
): Promise<any> => {
  const client = await getPostgreSQLClient();
  try {
    const result = await client.query(text, params);
    return result;
  } finally {
    client.release();
  }
};

/**
 * Execute multiple queries in a transaction
 */
export const executeTransaction = async (
  queries: Array<{ text: string; params?: any[] }>
): Promise<any[]> => {
  const client = await getPostgreSQLClient();
  try {
    await client.query('BEGIN');
    const results = [];
    
    for (const query of queries) {
      const result = await client.query(query.text, query.params);
      results.push(result);
    }
    
    await client.query('COMMIT');
    return results;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Close all database connections
 */
export const closeConnections = async (): Promise<void> => {
  try {
    if (pgPool) {
      await pgPool.end();
      logger.info('PostgreSQL connection pool closed');
    }
  } catch (error) {
    logger.error('Error closing database connections:', error);
  }
};

// Initialize connections when module is loaded
export const initializeDatabases = async (): Promise<void> => {
  await initializeSupabase();
  await initializePostgreSQL();
};

// Handle process termination
process.on('SIGINT', closeConnections);
process.on('SIGTERM', closeConnections);