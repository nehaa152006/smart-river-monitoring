/**
 * MongoDB Schema Definitions
 * 
 * This file contains the MongoDB schema definitions for the River Water Level Monitoring System.
 * MongoDB is used for time-series data storage, analytics, and historical data.
 */

import { Schema } from 'mongoose';

/**
 * Sensor Reading Schema
 * Stores raw sensor measurements with high-frequency data points
 */
export const SensorReadingSchema = new Schema({
  siteId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Site', 
    required: true,
    index: true 
  },
  deviceId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Device', 
    required: true,
    index: true 
  },
  timestamp: { 
    type: Date, 
    required: true,
    index: true 
  },
  readings: {
    waterLevel: { 
      type: Number, 
      required: true 
    },
    rawLevel: { 
      type: Number, 
      required: true 
    },
    temperature: Number,
    batteryVoltage: Number,
    signalStrength: Number,
    humidity: Number,
    pressure: Number
  },
  quality: {
    score: { 
      type: Number, 
      required: true,
      min: 0,
      max: 1 
    },
    flags: [String],
    calibrationApplied: Boolean
  },
  metadata: {
    firmware: String,
    sensorType: String,
    measurementMode: String,
    calibrationVersion: String
  }
}, {
  timestamps: true,
  // Enable TTL index for data retention
  expires: '90d'
});

// Indexes for common queries
SensorReadingSchema.index({ siteId: 1, timestamp: -1 });
SensorReadingSchema.index({ deviceId: 1, timestamp: -1 });
SensorReadingSchema.index({ 'quality.score': 1 });
SensorReadingSchema.index({ timestamp: 1 }, { 
  expireAfterSeconds: 7776000 // 90 days
});

/**
 * Aggregated Readings Schema
 * Stores hourly/daily aggregations for efficient historical queries
 */
export const AggregatedReadingSchema = new Schema({
  siteId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Site', 
    required: true,
    index: true 
  },
  interval: { 
    type: String, 
    enum: ['hourly', 'daily', 'weekly'], 
    required: true 
  },
  startTime: { 
    type: Date, 
    required: true,
    index: true 
  },
  endTime: { 
    type: Date, 
    required: true 
  },
  metrics: {
    avgWaterLevel: Number,
    minWaterLevel: Number,
    maxWaterLevel: Number,
    stdDevWaterLevel: Number,
    readings: Number, // count of readings
    avgBatteryVoltage: Number,
    avgSignalStrength: Number,
    qualityScores: {
      min: Number,
      max: Number,
      avg: Number
    }
  }
}, {
  timestamps: true
});

// Compound index for interval queries
AggregatedReadingSchema.index({ siteId: 1, interval: 1, startTime: -1 });

/**
 * Weather Data Schema
 * Stores weather conditions that might affect water levels
 */
export const WeatherDataSchema = new Schema({
  siteId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Site', 
    required: true 
  },
  timestamp: { 
    type: Date, 
    required: true 
  },
  temperature: Number,
  humidity: Number,
  precipitation: Number,
  windSpeed: Number,
  pressure: Number,
  conditions: String,
  source: String, // e.g., 'OpenWeatherMap', 'WeatherAPI'
  forecast: {
    isForecasted: Boolean,
    forecastTime: Date
  }
}, {
  timestamps: true
});

WeatherDataSchema.index({ siteId: 1, timestamp: -1 });

/**
 * Analytics Schema
 * Stores derived analytics and ML predictions
 */
export const AnalyticsSchema = new Schema({
  siteId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Site', 
    required: true 
  },
  timestamp: { 
    type: Date, 
    required: true 
  },
  predictions: {
    waterLevel: {
      next24h: Number,
      next48h: Number,
      next7d: Number,
      confidence: Number
    },
    floodRisk: {
      level: String,
      probability: Number
    }
  },
  anomalyDetection: {
    isAnomaly: Boolean,
    score: Number,
    type: String
  },
  correlations: {
    rainfall: Number,
    upstream: Number,
    seasonal: Number
  }
}, {
  timestamps: true
});

AnalyticsSchema.index({ siteId: 1, timestamp: -1 });

/**
 * Performance Metrics Schema
 * Stores system performance and health metrics
 */
export const PerformanceMetricsSchema = new Schema({
  deviceId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Device', 
    required: true 
  },
  timestamp: { 
    type: Date, 
    required: true 
  },
  metrics: {
    responseTime: Number,
    batteryDrainRate: Number,
    memoryUsage: Number,
    cpuUsage: Number,
    storageUsed: Number,
    errorCount: Number,
    warningCount: Number
  },
  status: {
    online: Boolean,
    lastHeartbeat: Date,
    errors: [String],
    warnings: [String]
  }
}, {
  timestamps: true
});

PerformanceMetricsSchema.index({ deviceId: 1, timestamp: -1 });

// Configuration for data retention and archival
export const DataRetentionConfig = {
  sensorReadings: {
    rawData: '90d',
    hourlyAggregation: '1y',
    dailyAggregation: '10y'
  },
  weatherData: '1y',
  analytics: '2y',
  performanceMetrics: '180d'
};

// Recommended indexes for optimization
export const RecommendedIndexes = [
  // Time-based queries
  { collection: 'sensorReadings', index: { timestamp: -1, siteId: 1 } },
  { collection: 'sensorReadings', index: { 'quality.score': 1 } },
  
  // Aggregation pipeline optimization
  { collection: 'aggregatedReadings', index: { siteId: 1, interval: 1, startTime: -1 } },
  
  // Analytics queries
  { collection: 'analytics', index: { siteId: 1, 'predictions.floodRisk.level': 1 } },
  
  // Performance monitoring
  { collection: 'performanceMetrics', index: { deviceId: 1, 'status.online': 1 } }
];

// Example aggregation pipeline for hourly data
export const HourlyAggregationPipeline = [
  {
    $group: {
      _id: {
        siteId: '$siteId',
        hour: { $dateTrunc: { date: '$timestamp', unit: 'hour' } }
      },
      avgWaterLevel: { $avg: '$readings.waterLevel' },
      minWaterLevel: { $min: '$readings.waterLevel' },
      maxWaterLevel: { $max: '$readings.waterLevel' },
      readingCount: { $sum: 1 }
    }
  },
  {
    $project: {
      siteId: '$_id.siteId',
      timestamp: '$_id.hour',
      metrics: {
        avg: '$avgWaterLevel',
        min: '$minWaterLevel',
        max: '$maxWaterLevel',
        count: '$readingCount'
      }
    }
  }
];

// Sharding strategy recommendations
export const ShardingRecommendations = {
  sensorReadings: {
    key: { siteId: 1, timestamp: 1 },
    unique: true
  },
  aggregatedReadings: {
    key: { siteId: 1 }
  }
};