import mongoose, { Schema, Document, Model } from 'mongoose';
import { SensorReading, SensorReadingData, DataQuality } from '../../types/sensor.types';

// Define the interface that extends mongoose Document
interface ISensorReading extends SensorReading, Document {}

// Tilt readings schema
const TiltSchema = new Schema({
  pitch: {
    type: Number,
    required: true,
    min: -90,
    max: 90
  },
  roll: {
    type: Number,
    required: true,
    min: -180,
    max: 180
  }
}, { _id: false });

// Battery readings schema
const BatterySchema = new Schema({\n  voltage: {\n    type: Number,\n    required: true,\n    min: 0,\n    max: 50\n  },\n  percentage: {\n    type: Number,\n    required: true,\n    min: 0,\n    max: 100\n  }\n}, { _id: false });

// Connectivity readings schema
const ConnectivitySchema = new Schema({\n  signalStrength: {\n    type: Number,\n    required: true,\n    min: -200,\n    max: 0\n  },\n  networkType: {\n    type: String,\n    required: true,\n    enum: ['4G', '3G', '2G', 'WiFi', 'LoRa', 'Ethernet']\n  }\n}, { _id: false });

// Sensor readings data schema
const ReadingsSchema = new Schema({\n  waterLevel: {\n    type: Number,\n    required: true,\n    min: 0,\n    max: 100,\n    index: true // Index for efficient queries\n  },\n  tilt: {\n    type: TiltSchema,\n    required: true\n  },\n  battery: {\n    type: BatterySchema,\n    required: true\n  },\n  connectivity: {\n    type: ConnectivitySchema,\n    required: true\n  },\n  temperature: {\n    type: Number,\n    min: -50,\n    max: 100\n  },\n  humidity: {\n    type: Number,\n    min: 0,\n    max: 100\n  }\n}, { _id: false });

// Data quality schema
const DataQualitySchema = new Schema({\n  isValid: {\n    type: Boolean,\n    required: true,\n    default: true\n  },\n  qualityScore: {\n    type: Number,\n    required: true,\n    min: 0,\n    max: 1,\n    default: 1\n  },\n  flags: [{\n    type: String,\n    enum: [\n      'outlier', \n      'missing_data', \n      'sensor_error', \n      'calibration_drift',\n      'low_battery',\n      'poor_connectivity',\n      'extreme_tilt'\n    ]\n  }]\n}, { _id: false });

// Main sensor reading schema
const SensorReadingSchema = new Schema({\n  deviceId: {\n    type: String,\n    required: true,\n    index: true // Index for efficient device-based queries\n  },\n  siteId: {\n    type: String,\n    required: true,\n    index: true // Index for efficient site-based queries\n  },\n  timestamp: {\n    type: Date,\n    required: true,\n    index: true // Index for time-based queries\n  },\n  readings: {\n    type: ReadingsSchema,\n    required: true\n  },\n  dataQuality: {\n    type: DataQualitySchema,\n    required: true,\n    default: () => ({\n      isValid: true,\n      qualityScore: 1,\n      flags: []\n    })\n  },\n  createdAt: {\n    type: Date,\n    default: Date.now,\n    index: true\n  }\n}, {\n  timestamps: false, // We handle timestamps manually\n  collection: 'sensor_readings' // Explicit collection name\n});

// Create compound indexes for efficient queries
SensorReadingSchema.index({ deviceId: 1, timestamp: -1 }); // Device time series
SensorReadingSchema.index({ siteId: 1, timestamp: -1 }); // Site time series  
SensorReadingSchema.index({ timestamp: -1, 'dataQuality.isValid': 1 }); // Valid readings by time
SensorReadingSchema.index({ 'readings.waterLevel': 1, timestamp: -1 }); // Water level queries
SensorReadingSchema.index({ createdAt: 1 }, { expireAfterSeconds: 31536000 }); // TTL index (1 year)

// Static methods for the model
SensorReadingSchema.statics.findByDeviceId = function(\n  deviceId: string,\n  startDate?: Date,\n  endDate?: Date,\n  limit: number = 100\n) {\n  const query: any = { deviceId };\n  \n  if (startDate || endDate) {\n    query.timestamp = {};\n    if (startDate) query.timestamp.$gte = startDate;\n    if (endDate) query.timestamp.$lte = endDate;\n  }\n  \n  return this.find(query)\n    .sort({ timestamp: -1 })\n    .limit(limit);\n};

SensorReadingSchema.statics.findBySiteId = function(\n  siteId: string,\n  startDate?: Date,\n  endDate?: Date,\n  limit: number = 100\n) {\n  const query: any = { siteId };\n  \n  if (startDate || endDate) {\n    query.timestamp = {};\n    if (startDate) query.timestamp.$gte = startDate;\n    if (endDate) query.timestamp.$lte = endDate;\n  }\n  \n  return this.find(query)\n    .sort({ timestamp: -1 })\n    .limit(limit);\n};

SensorReadingSchema.statics.getLatestReading = function(deviceId: string) {\n  return this.findOne({ deviceId })\n    .sort({ timestamp: -1 });\n};

SensorReadingSchema.statics.checkDuplicate = function(\n  deviceId: string,\n  timestamp: Date,\n  toleranceMs: number = 60000 // 1 minute tolerance\n) {\n  const startTime = new Date(timestamp.getTime() - toleranceMs);\n  const endTime = new Date(timestamp.getTime() + toleranceMs);\n  \n  return this.findOne({\n    deviceId,\n    timestamp: {\n      $gte: startTime,\n      $lte: endTime\n    }\n  });\n};

SensorReadingSchema.statics.getAggregatedData = function(\n  query: any,\n  groupBy: 'hour' | 'day' | 'week' | 'month'\n) {\n  const groupByFormat = {\n    hour: { $dateToString: { format: '%Y-%m-%d-%H', date: '$timestamp' } },\n    day: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },\n    week: { $dateToString: { format: '%Y-W%U', date: '$timestamp' } },\n    month: { $dateToString: { format: '%Y-%m', date: '$timestamp' } }\n  };\n  \n  return this.aggregate([\n    { $match: query },\n    {\n      $group: {\n        _id: groupByFormat[groupBy],\n        avgWaterLevel: { $avg: '$readings.waterLevel' },\n        minWaterLevel: { $min: '$readings.waterLevel' },\n        maxWaterLevel: { $max: '$readings.waterLevel' },\n        avgBatteryPercentage: { $avg: '$readings.battery.percentage' },\n        avgSignalStrength: { $avg: '$readings.connectivity.signalStrength' },\n        count: { $sum: 1 },\n        avgQualityScore: { $avg: '$dataQuality.qualityScore' }\n      }\n    },\n    { $sort: { _id: -1 } }\n  ]);\n};

// Instance methods
SensorReadingSchema.methods.validateData = function(): { isValid: boolean; flags: string[] } {\n  const flags: string[] = [];\n  let isValid = true;\n  \n  // Check water level bounds\n  if (this.readings.waterLevel < 0 || this.readings.waterLevel > 100) {\n    flags.push('outlier');\n    isValid = false;\n  }\n  \n  // Check battery level\n  if (this.readings.battery.percentage < 20) {\n    flags.push('low_battery');\n  }\n  \n  // Check signal strength\n  if (this.readings.connectivity.signalStrength < -120) {\n    flags.push('poor_connectivity');\n  }\n  \n  // Check tilt (device stability)\n  const tiltMagnitude = Math.sqrt(\n    Math.pow(this.readings.tilt.pitch, 2) + \n    Math.pow(this.readings.tilt.roll, 2)\n  );\n  if (tiltMagnitude > 30) { // More than 30 degrees from vertical\n    flags.push('extreme_tilt');\n  }\n  \n  return { isValid, flags };\n};

SensorReadingSchema.methods.calculateQualityScore = function(): number {\n  let score = 1.0;\n  \n  // Reduce score based on battery level\n  const batteryPenalty = Math.max(0, (20 - this.readings.battery.percentage) / 20 * 0.2);\n  score -= batteryPenalty;\n  \n  // Reduce score based on signal strength\n  const signalPenalty = Math.max(0, (-120 - this.readings.connectivity.signalStrength) / 80 * 0.3);\n  score -= signalPenalty;\n  \n  // Reduce score based on tilt\n  const tiltMagnitude = Math.sqrt(\n    Math.pow(this.readings.tilt.pitch, 2) + \n    Math.pow(this.readings.tilt.roll, 2)\n  );\n  const tiltPenalty = Math.min(0.3, tiltMagnitude / 30 * 0.3);\n  score -= tiltPenalty;\n  \n  return Math.max(0, Math.min(1, score));\n};

// Pre-save middleware to validate and set quality metrics
SensorReadingSchema.pre('save', function(next) {\n  if (this.isNew) {\n    const validation = this.validateData();\n    this.dataQuality.isValid = validation.isValid;\n    this.dataQuality.flags = validation.flags;\n    this.dataQuality.qualityScore = this.calculateQualityScore();\n  }\n  next();\n});

// Create and export the model
export const SensorReadingModel: Model<ISensorReading> = mongoose.model<ISensorReading>('SensorReading', SensorReadingSchema);

export default SensorReadingModel;