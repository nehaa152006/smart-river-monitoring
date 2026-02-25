import mongoose, { Schema, Document, Model } from 'mongoose';
import { SensorReading } from '../../types/sensor.types';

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
const BatterySchema = new Schema({
  voltage: {
    type: Number,
    required: true,
    min: 0,
    max: 50
  },
  percentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  }
}, { _id: false });

// Connectivity readings schema
const ConnectivitySchema = new Schema({
  signalStrength: {
    type: Number,
    required: true,
    min: -200,
    max: 0
  },
  networkType: {
    type: String,
    required: true,
    enum: ['4G', '3G', '2G', 'WiFi', 'LoRa', 'Ethernet']
  }
}, { _id: false });

// Sensor readings data schema
const ReadingsSchema = new Schema({
  waterLevel: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    index: true
  },
  tilt: {
    type: TiltSchema,
    required: true
  },
  battery: {
    type: BatterySchema,
    required: true
  },
  connectivity: {
    type: ConnectivitySchema,
    required: true
  },
  temperature: {
    type: Number,
    min: -50,
    max: 100
  },
  humidity: {
    type: Number,
    min: 0,
    max: 100
  }
}, { _id: false });

// Data quality schema
const DataQualitySchema = new Schema({
  isValid: {
    type: Boolean,
    required: true,
    default: true
  },
  qualityScore: {
    type: Number,
    required: true,
    min: 0,
    max: 1,
    default: 1
  },
  flags: [{
    type: String,
    enum: [
      'outlier', 
      'missing_data', 
      'sensor_error', 
      'calibration_drift',
      'low_battery',
      'poor_connectivity',
      'extreme_tilt'
    ]
  }]
}, { _id: false });

// Main sensor reading schema
const SensorReadingSchema = new Schema({
  deviceId: {
    type: String,
    required: true,
    index: true
  },
  siteId: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    required: true,
    index: true
  },
  readings: {
    type: ReadingsSchema,
    required: true
  },
  dataQuality: {
    type: DataQualitySchema,
    required: true,
    default: () => ({
      isValid: true,
      qualityScore: 1,
      flags: []
    })
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: false,
  collection: 'sensor_readings'
});

// Create compound indexes for efficient queries
SensorReadingSchema.index({ deviceId: 1, timestamp: -1 });
SensorReadingSchema.index({ siteId: 1, timestamp: -1 });
SensorReadingSchema.index({ timestamp: -1, 'dataQuality.isValid': 1 });
SensorReadingSchema.index({ 'readings.waterLevel': 1, timestamp: -1 });
SensorReadingSchema.index({ createdAt: 1 }, { expireAfterSeconds: 31536000 }); // TTL: 1 year

// Static methods for the model
SensorReadingSchema.statics.findByDeviceId = function(
  deviceId: string,
  startDate?: Date,
  endDate?: Date,
  limit: number = 100
) {
  const query: any = { deviceId };
  
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = startDate;
    if (endDate) query.timestamp.$lte = endDate;
  }
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(limit);
};

SensorReadingSchema.statics.findBySiteId = function(
  siteId: string,
  startDate?: Date,
  endDate?: Date,
  limit: number = 100
) {
  const query: any = { siteId };
  
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = startDate;
    if (endDate) query.timestamp.$lte = endDate;
  }
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(limit);
};

SensorReadingSchema.statics.getLatestReading = function(deviceId: string) {
  return this.findOne({ deviceId })
    .sort({ timestamp: -1 });
};

SensorReadingSchema.statics.checkDuplicate = function(
  deviceId: string,
  timestamp: Date,
  toleranceMs: number = 60000 // 1 minute tolerance
) {
  const startTime = new Date(timestamp.getTime() - toleranceMs);
  const endTime = new Date(timestamp.getTime() + toleranceMs);
  
  return this.findOne({
    deviceId,
    timestamp: {
      $gte: startTime,
      $lte: endTime
    }
  });
};

SensorReadingSchema.statics.getAggregatedData = function(
  query: any,
  groupBy: 'hour' | 'day' | 'week' | 'month'
) {
  const groupByFormat = {
    hour: { $dateToString: { format: '%Y-%m-%d-%H', date: '$timestamp' } },
    day: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
    week: { $dateToString: { format: '%Y-W%U', date: '$timestamp' } },
    month: { $dateToString: { format: '%Y-%m', date: '$timestamp' } }
  };
  
  return this.aggregate([
    { $match: query },
    {
      $group: {
        _id: groupByFormat[groupBy],
        avgWaterLevel: { $avg: '$readings.waterLevel' },
        minWaterLevel: { $min: '$readings.waterLevel' },
        maxWaterLevel: { $max: '$readings.waterLevel' },
        avgBatteryPercentage: { $avg: '$readings.battery.percentage' },
        avgSignalStrength: { $avg: '$readings.connectivity.signalStrength' },
        count: { $sum: 1 },
        avgQualityScore: { $avg: '$dataQuality.qualityScore' }
      }
    },
    { $sort: { _id: -1 } }
  ]);
};

// Instance methods
SensorReadingSchema.methods.validateData = function(): { isValid: boolean; flags: string[] } {
  const flags: string[] = [];
  let isValid = true;
  
  // Check water level bounds
  if (this.readings.waterLevel < 0 || this.readings.waterLevel > 100) {
    flags.push('outlier');
    isValid = false;
  }
  
  // Check battery level
  if (this.readings.battery.percentage < 20) {
    flags.push('low_battery');
  }
  
  // Check signal strength
  if (this.readings.connectivity.signalStrength < -120) {
    flags.push('poor_connectivity');
  }
  
  // Check tilt (device stability)
  const tiltMagnitude = Math.sqrt(
    Math.pow(this.readings.tilt.pitch, 2) + 
    Math.pow(this.readings.tilt.roll, 2)
  );
  if (tiltMagnitude > 30) { // More than 30 degrees from vertical
    flags.push('extreme_tilt');
  }
  
  return { isValid, flags };
};

SensorReadingSchema.methods.calculateQualityScore = function(): number {
  let score = 1.0;
  
  // Reduce score based on battery level
  const batteryPenalty = Math.max(0, (20 - this.readings.battery.percentage) / 20 * 0.2);
  score -= batteryPenalty;
  
  // Reduce score based on signal strength
  const signalPenalty = Math.max(0, (-120 - this.readings.connectivity.signalStrength) / 80 * 0.3);
  score -= signalPenalty;
  
  // Reduce score based on tilt
  const tiltMagnitude = Math.sqrt(
    Math.pow(this.readings.tilt.pitch, 2) + 
    Math.pow(this.readings.tilt.roll, 2)
  );
  const tiltPenalty = Math.min(0.3, tiltMagnitude / 30 * 0.3);
  score -= tiltPenalty;
  
  return Math.max(0, Math.min(1, score));
};

// Pre-save middleware to validate and set quality metrics
SensorReadingSchema.pre('save', function(next) {
  if (this.isNew) {
    const validation = this.validateData();
    this.dataQuality.isValid = validation.isValid;
    this.dataQuality.flags = validation.flags;
    this.dataQuality.qualityScore = this.calculateQualityScore();
  }
  next();
});

// Create and export the model
export const SensorReadingModel: Model<ISensorReading> = mongoose.model<ISensorReading>('SensorReading', SensorReadingSchema);

export default SensorReadingModel;