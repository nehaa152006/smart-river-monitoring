import dotenv from 'dotenv';
import Joi from 'joi';

dotenv.config();

// Environment variables validation schema
const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(5000),
  HOST: Joi.string().default('localhost'),
  
  // JWT Configuration
  JWT_SECRET: Joi.string().required(),
  JWT_REFRESH_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().default('1h'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  
  // Database - PostgreSQL (Supabase)
  SUPABASE_URL: Joi.string().uri().required(),
  SUPABASE_ANON_KEY: Joi.string().required(),
  SUPABASE_SERVICE_ROLE_KEY: Joi.string().required(),
  
  // Database - MongoDB
  MONGODB_URI: Joi.string().required(),
  MONGODB_DB_NAME: Joi.string().default('river_monitoring'),
  
  // Email Configuration
  EMAIL_HOST: Joi.string().default('smtp.gmail.com'),
  EMAIL_PORT: Joi.number().default(587),
  EMAIL_SECURE: Joi.boolean().default(false),
  EMAIL_USER: Joi.string().email(),
  EMAIL_PASSWORD: Joi.string(),
  EMAIL_FROM: Joi.string(),
  
  // SMS Configuration (Twilio)
  TWILIO_ACCOUNT_SID: Joi.string(),
  TWILIO_AUTH_TOKEN: Joi.string(),
  TWILIO_PHONE_NUMBER: Joi.string(),
  
  // Firebase Configuration
  FIREBASE_SERVICE_ACCOUNT_PATH: Joi.string(),
  FIREBASE_SERVICE_ACCOUNT: Joi.string(),
  FIREBASE_PROJECT_ID: Joi.string(),
  
  // Weather API
  WEATHER_API_KEY: Joi.string(),
  WEATHER_API_URL: Joi.string().uri().default('http://api.openweathermap.org/data/2.5'),
  
  // Security
  BCRYPT_SALT_ROUNDS: Joi.number().default(12),
  RATE_LIMIT_WINDOW_MS: Joi.number().default(900000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: Joi.number().default(100),
  
  // Background Jobs
  ENABLE_JOBS: Joi.boolean().default(true),
  FORECAST_JOB_INTERVAL: Joi.string().default('0 */30 * * * *'), // Every 30 minutes
  HEALTH_SCORE_JOB_INTERVAL: Joi.string().default('0 0 */6 * * *'), // Every 6 hours
  ALERT_JOB_INTERVAL: Joi.string().default('0 */5 * * * *'), // Every 5 minutes
  WEATHER_SYNC_JOB_INTERVAL: Joi.string().default('0 0 */3 * * *'), // Every 3 hours
  CLEANUP_JOB_INTERVAL: Joi.string().default('0 0 2 * * *'), // Daily at 2 AM
  
  // ML Model
  ML_MODEL_URL: Joi.string().uri(),
  ML_MODEL_API_KEY: Joi.string(),
  
  // Logging
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug').default('info'),
  LOG_FILE: Joi.string().default('logs/app.log'),
}).unknown();

const { error, value: envVars } = envSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

export const config = {
  env: envVars.NODE_ENV,
  port: envVars.PORT,
  host: envVars.HOST,
  
  jwt: {
    secret: envVars.JWT_SECRET,
    refreshSecret: envVars.JWT_REFRESH_SECRET,
    expiresIn: envVars.JWT_EXPIRES_IN,
    refreshExpiresIn: envVars.JWT_REFRESH_EXPIRES_IN,
  },
  
  database: {
    supabase: {
      url: envVars.SUPABASE_URL,
      anonKey: envVars.SUPABASE_ANON_KEY,
      serviceRoleKey: envVars.SUPABASE_SERVICE_ROLE_KEY,
    },
    mongodb: {
      uri: envVars.MONGODB_URI,
      dbName: envVars.MONGODB_DB_NAME,
    },
  },
  
  email: {
    host: envVars.EMAIL_HOST,
    port: envVars.EMAIL_PORT,
    secure: envVars.EMAIL_SECURE,
    user: envVars.EMAIL_USER,
    password: envVars.EMAIL_PASSWORD,
    from: envVars.EMAIL_FROM,
  },
  
  twilio: {
    accountSid: envVars.TWILIO_ACCOUNT_SID,
    authToken: envVars.TWILIO_AUTH_TOKEN,
    phoneNumber: envVars.TWILIO_PHONE_NUMBER,
  },
  
  firebase: {
    serviceAccountPath: envVars.FIREBASE_SERVICE_ACCOUNT_PATH,
    serviceAccount: envVars.FIREBASE_SERVICE_ACCOUNT ? JSON.parse(envVars.FIREBASE_SERVICE_ACCOUNT) : undefined,
    projectId: envVars.FIREBASE_PROJECT_ID,
  },
  
  weather: {
    apiKey: envVars.WEATHER_API_KEY,
    apiUrl: envVars.WEATHER_API_URL,
  },
  
  security: {
    bcryptSaltRounds: envVars.BCRYPT_SALT_ROUNDS,
    rateLimitWindowMs: envVars.RATE_LIMIT_WINDOW_MS,
    rateLimitMaxRequests: envVars.RATE_LIMIT_MAX_REQUESTS,
  },
  
  jobs: {
    enabled: envVars.ENABLE_JOBS,
    intervals: {
      forecast: envVars.FORECAST_JOB_INTERVAL,
      healthScore: envVars.HEALTH_SCORE_JOB_INTERVAL,
      alert: envVars.ALERT_JOB_INTERVAL,
      weatherSync: envVars.WEATHER_SYNC_JOB_INTERVAL,
      cleanup: envVars.CLEANUP_JOB_INTERVAL,
    },
  },
  
  ml: {
    modelUrl: envVars.ML_MODEL_URL,
    apiKey: envVars.ML_MODEL_API_KEY,
  },
  
  logging: {
    level: envVars.LOG_LEVEL,
    file: envVars.LOG_FILE,
  },
} as const;

export default config;