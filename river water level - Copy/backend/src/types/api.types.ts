import { Request } from 'express';
import { JWTPayload } from './auth.types';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  errors?: Record<string, string>;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface AuthenticatedRequest extends Request {
  user?: JWTPayload;
}

export interface PaginationQuery {
  page?: string;
  limit?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DateRangeQuery {
  startDate?: string;
  endDate?: string;
}

export interface ExportQuery extends DateRangeQuery {
  format?: 'csv' | 'json';
  fields?: string[];
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface ApiError extends Error {
  statusCode: number;
  code?: string;
  details?: any;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  services: {
    database: {
      postgresql: 'connected' | 'disconnected';
      mongodb: 'connected' | 'disconnected';
    };
    external: {
      weather: 'available' | 'unavailable';
      ml_model: 'available' | 'unavailable';
    };
  };
}

export interface BackgroundJobStatus {
  name: string;
  status: 'running' | 'idle' | 'error';
  lastRun?: Date;
  nextRun?: Date;
  errorMessage?: string;
}

export interface SystemStats {
  totalSites: number;
  totalDevices: number;
  activeSensors: number;
  totalReadingsToday: number;
  activeAlerts: number;
  systemHealth: number; // 0-100
}

// Request validation schemas
export interface CreateSiteValidation {
  name: string;
  latitude: number;
  longitude: number;
  riverName?: string;
  normalLevel?: number;
  warningThreshold?: number;
  dangerThreshold?: number;
  criticalThreshold?: number;
}

export interface UpdateSiteValidation {
  name?: string;
  latitude?: number;
  longitude?: number;
  riverName?: string;
  normalLevel?: number;
  warningThreshold?: number;
  dangerThreshold?: number;
  criticalThreshold?: number;
  isActive?: boolean;
}

export interface CreateDeviceValidation {
  siteId: string;
  deviceName: string;
  deviceType?: string;
  serialNumber?: string;
  firmwareVersion?: string;
  installationDate?: string;
  calibrationOffset?: number;
  tiltBaselinePitch?: number;
  tiltBaselineRoll?: number;
}

export interface SensorDataValidation {
  deviceId: string;
  timestamp: string;
  readings: {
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
  };
}