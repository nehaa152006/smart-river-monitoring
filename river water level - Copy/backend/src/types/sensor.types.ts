import { Document, ObjectId } from 'mongoose';

export interface Site {
  id: string;
  name: string;
  description?: string;
  latitude: number;
  longitude: number;
  riverName?: string;
  normalLevel?: number;
  warningThreshold?: number;
  dangerThreshold?: number;
  criticalThreshold?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteCreateRequest {
  name: string;
  description?: string;
  latitude: number;
  longitude: number;
  riverName?: string;
  normalLevel?: number;
  warningThreshold?: number;
  dangerThreshold?: number;
  criticalThreshold?: number;
}

export interface SiteUpdateRequest {
  name?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  riverName?: string;
  normalLevel?: number;
  warningThreshold?: number;
  dangerThreshold?: number;
  criticalThreshold?: number;
  isActive?: boolean;
}

export interface Device {
  id: string;
  siteId: string;
  deviceName: string;
  deviceType: string;
  serialNumber?: string;
  firmwareVersion?: string;
  installationDate?: Date;
  calibrationOffset: number;
  tiltBaselinePitch: number;
  tiltBaselineRoll: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeviceCreateRequest {
  siteId: string;
  deviceName: string;
  deviceType?: string;
  serialNumber?: string;
  firmwareVersion?: string;
  installationDate?: Date;
  calibrationOffset?: number;
  tiltBaselinePitch?: number;
  tiltBaselineRoll?: number;
}

export interface DeviceUpdateRequest {
  deviceName?: string;
  deviceType?: string;
  serialNumber?: string;
  firmwareVersion?: string;
  installationDate?: Date;
  calibrationOffset?: number;
  tiltBaselinePitch?: number;
  tiltBaselineRoll?: number;
  isActive?: boolean;
}

export interface SensorReadingData {
  waterLevel: number;
  tilt: {
    pitch: number;
    roll: number;
  };
  battery: {
    voltage: number;
    percentage: number;
  };
  connectivity: {
    signalStrength: number;
    networkType: string;
  };
  temperature?: number;
  humidity?: number;
}

export interface DataQuality {
  isValid: boolean;
  qualityScore: number;
  flags: string[];
}

export interface SensorReading {
  _id?: ObjectId;
  deviceId: string;
  siteId: string;
  timestamp: Date;
  readings: SensorReadingData;
  dataQuality: DataQuality;
  createdAt: Date;
}

export interface SensorReadingRequest {
  deviceId: string;
  timestamp: Date;
  readings: SensorReadingData;
}

export interface BulkSensorReadingRequest {
  readings: SensorReadingRequest[];
}

export interface WaterLevelForecast extends Document {
  _id: ObjectId;
  siteId: string;
  generatedAt: Date;
  modelVersion: string;
  forecasts: ForecastPoint[];
  inputData: {
    historicalHours: number;
    weatherData: any;
    upstreamData?: any;
  };
}

export interface ForecastPoint {
  timestamp: Date;
  predictedLevel: number;
  confidence: number;
  upperBound: number;
  lowerBound: number;
}

export interface SensorHealthScore extends Document {
  _id: ObjectId;
  deviceId: string;
  siteId: string;
  timestamp: Date;
  overallScore: number;
  components: {
    batteryHealth: number;
    tiltStability: number;
    dataQuality: number;
    connectivity: number;
    calibrationDrift: number;
  };
  predictedMaintenanceDate?: Date;
  recommendations: string[];
  createdAt: Date;
}

export interface WeatherData extends Document {
  _id: ObjectId;
  location: {
    latitude: number;
    longitude: number;
  };
  timestamp: Date;
  data: {
    temperature: number;
    humidity: number;
    precipitation: number;
    windSpeed: number;
    pressure: number;
    forecast?: WeatherForecastPoint[];
  };
  source: string;
  expiresAt: Date;
}

export interface WeatherForecastPoint {
  timestamp: Date;
  precipitation: number;
  temperature: number;
}

export interface SensorDataQuery {
  siteId?: string;
  deviceId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

export interface AggregatedData {
  period: string;
  avgWaterLevel: number;
  minWaterLevel: number;
  maxWaterLevel: number;
  avgBatteryPercentage: number;
  dataQualityScore: number;
  readingCount: number;
}