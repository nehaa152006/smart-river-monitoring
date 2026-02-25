import SensorReadingModel from '../models/mongodb/SensorReading.clean';
import { DeviceModel } from '../models/postgresql/Device';
import { SiteModel } from '../models/postgresql/Site';
import { 
  SensorReadingRequest, 
  BulkSensorReadingRequest, 
  SensorDataQuery,
  AggregatedData 
} from '../types/sensor.types';
import { logger } from '../utils/logger';
import { createApiError } from '../middleware/error-handler.middleware';

export class SensorDataService {
  /**
   * Ingest a single sensor reading
   */
  static async ingestSensorReading(readingData: SensorReadingRequest): Promise<any> {
    try {
      // Verify device exists and get site info
      const device = await DeviceModel.getDeviceWithSiteInfo(readingData.deviceId);
      if (!device) {
        throw createApiError('Device not found', 404);
      }

      if (!device.isActive) {
        throw createApiError('Device is inactive', 400);
      }

      // Check for duplicate readings (within 1 minute tolerance)
      const duplicate = await SensorReadingModel.checkDuplicate(
        readingData.deviceId,
        readingData.timestamp,
        60000 // 1 minute tolerance
      );

      if (duplicate) {
        logger.warn('Duplicate sensor reading detected', {
          deviceId: readingData.deviceId,
          timestamp: readingData.timestamp,
          existingId: duplicate._id
        });
        return duplicate; // Return existing reading
      }

      // Create new sensor reading
      const sensorReading = new SensorReadingModel({
        deviceId: readingData.deviceId,
        siteId: device.siteId,
        timestamp: readingData.timestamp,
        readings: readingData.readings,
        createdAt: new Date()
      });

      // Save the reading (triggers validation and quality scoring)
      const savedReading = await sensorReading.save();

      logger.info('Sensor reading ingested successfully', {
        deviceId: readingData.deviceId,
        siteId: device.siteId,
        readingId: savedReading._id,
        waterLevel: readingData.readings.waterLevel,
        qualityScore: savedReading.dataQuality.qualityScore
      });

      return savedReading;
    } catch (error) {
      logger.error('Failed to ingest sensor reading', { error, readingData });
      throw error;
    }
  }

  /**
   * Ingest multiple sensor readings in bulk
   */
  static async ingestBulkSensorReadings(bulkData: BulkSensorReadingRequest): Promise<{
    successful: number;
    failed: number;
    errors: any[];
    results: any[];
  }> {
    const results = [];
    const errors = [];
    let successful = 0;
    let failed = 0;

    try {
      // Process readings in batches to avoid overwhelming the database
      const batchSize = 100;
      const batches = [];
      
      for (let i = 0; i < bulkData.readings.length; i += batchSize) {
        batches.push(bulkData.readings.slice(i, i + batchSize));
      }

      for (const batch of batches) {
        const batchPromises = batch.map(async (reading, index) => {
          try {
            const result = await this.ingestSensorReading(reading);
            successful++;
            return { index, success: true, data: result };
          } catch (error) {
            failed++;
            const errorInfo = {
              index,
              deviceId: reading.deviceId,
              timestamp: reading.timestamp,
              error: error.message
            };
            errors.push(errorInfo);
            return { index, success: false, error: errorInfo };
          }
        });

        const batchResults = await Promise.allSettled(batchPromises);
        results.push(...batchResults);
      }

      logger.info('Bulk sensor data ingestion completed', {
        totalReadings: bulkData.readings.length,
        successful,
        failed,
        errorCount: errors.length
      });

      return {
        successful,
        failed,
        errors,
        results: results.filter(r => r.status === 'fulfilled' && r.value.success)
                       .map(r => (r as any).value.data)
      };
    } catch (error) {
      logger.error('Bulk sensor data ingestion failed', { error, readingsCount: bulkData.readings.length });
      throw error;
    }
  }

  /**
   * Get sensor readings with filters and pagination
   */
  static async getSensorReadings(query: SensorDataQuery): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const {
        siteId,
        deviceId,
        startDate,
        endDate,
        limit = 100,
        offset = 0
      } = query;

      // Build MongoDB query
      const mongoQuery: any = {};

      if (deviceId) {
        mongoQuery.deviceId = deviceId;
      } else if (siteId) {
        mongoQuery.siteId = siteId;
      }

      if (startDate || endDate) {
        mongoQuery.timestamp = {};
        if (startDate) mongoQuery.timestamp.$gte = startDate;
        if (endDate) mongoQuery.timestamp.$lte = endDate;
      }

      // Execute query with pagination
      const [data, total] = await Promise.all([
        SensorReadingModel.find(mongoQuery)
          .sort({ timestamp: -1 })
          .skip(offset)
          .limit(limit)
          .lean(), // Use lean() for better performance
        SensorReadingModel.countDocuments(mongoQuery)
      ]);

      const page = Math.floor(offset / limit) + 1;

      logger.debug('Sensor readings retrieved', {
        query: mongoQuery,
        resultCount: data.length,
        total,
        page
      });

      return {
        data,
        total,
        page,
        limit
      };
    } catch (error) {
      logger.error('Failed to get sensor readings', { error, query });
      throw error;
    }
  }

  /**
   * Get latest reading for a device
   */
  static async getLatestReading(deviceId: string): Promise<any> {
    try {
      // Verify device exists
      const device = await DeviceModel.findById(deviceId);
      if (!device) {
        throw createApiError('Device not found', 404);
      }

      const latestReading = await SensorReadingModel.getLatestReading(deviceId);
      
      if (!latestReading) {
        throw createApiError('No readings found for this device', 404);
      }

      logger.debug('Latest reading retrieved', {
        deviceId,
        readingId: latestReading._id,
        timestamp: latestReading.timestamp
      });

      return latestReading;
    } catch (error) {
      if (error.statusCode) {
        throw error;
      }
      logger.error('Failed to get latest reading', { error, deviceId });
      throw error;
    }
  }

  /**
   * Get aggregated sensor data
   */
  static async getAggregatedData(
    siteId: string,
    groupBy: 'hour' | 'day' | 'week' | 'month',
    startDate?: Date,
    endDate?: Date
  ): Promise<AggregatedData[]> {
    try {
      // Verify site exists
      const site = await SiteModel.findById(siteId);
      if (!site) {
        throw createApiError('Site not found', 404);
      }

      // Build query
      const query: any = { siteId };
      if (startDate || endDate) {
        query.timestamp = {};
        if (startDate) query.timestamp.$gte = startDate;
        if (endDate) query.timestamp.$lte = endDate;
      }

      // Get aggregated data from MongoDB
      const aggregatedResults = await SensorReadingModel.getAggregatedData(query, groupBy);

      // Transform results to match our interface
      const aggregatedData: AggregatedData[] = aggregatedResults.map(result => ({
        period: result._id,
        avgWaterLevel: Math.round(result.avgWaterLevel * 100) / 100,
        minWaterLevel: Math.round(result.minWaterLevel * 100) / 100,
        maxWaterLevel: Math.round(result.maxWaterLevel * 100) / 100,
        avgBatteryPercentage: Math.round(result.avgBatteryPercentage * 100) / 100,
        dataQualityScore: Math.round(result.avgQualityScore * 100) / 100,
        readingCount: result.count
      }));

      logger.debug('Aggregated data retrieved', {
        siteId,
        groupBy,
        resultCount: aggregatedData.length,
        dateRange: { startDate, endDate }
      });

      return aggregatedData;
    } catch (error) {
      if (error.statusCode) {
        throw error;
      }
      logger.error('Failed to get aggregated data', { error, siteId, groupBy });
      throw error;
    }
  }

  /**
   * Export sensor data to different formats
   */
  static async exportSensorData(
    query: SensorDataQuery,
    format: 'json' | 'csv'
  ): Promise<{ data: any; contentType: string; filename: string }> {
    try {
      const sensorData = await this.getSensorReadings({
        ...query,
        limit: 10000 // Large limit for export
      });

      const timestamp = new Date().toISOString().split('T')[0];
      const devicePrefix = query.deviceId ? `device-${query.deviceId}` : `site-${query.siteId}`;
      
      if (format === 'json') {
        return {
          data: JSON.stringify(sensorData.data, null, 2),
          contentType: 'application/json',
          filename: `sensor-data-${devicePrefix}-${timestamp}.json`
        };
      } else if (format === 'csv') {
        const csvData = this.convertToCSV(sensorData.data);
        return {
          data: csvData,
          contentType: 'text/csv',
          filename: `sensor-data-${devicePrefix}-${timestamp}.csv`
        };
      } else {
        throw createApiError('Invalid export format', 400);
      }
    } catch (error) {
      logger.error('Failed to export sensor data', { error, query, format });
      throw error;
    }
  }

  /**
   * Get sensor data statistics for a site or device
   */
  static async getSensorDataStats(siteId?: string, deviceId?: string): Promise<{
    totalReadings: number;
    validReadings: number;
    avgQualityScore: number;
    latestReading: Date | null;
    oldestReading: Date | null;
  }> {
    try {
      const query: any = {};
      if (deviceId) {
        query.deviceId = deviceId;
      } else if (siteId) {
        query.siteId = siteId;
      } else {
        throw createApiError('Either siteId or deviceId is required', 400);
      }

      const stats = await SensorReadingModel.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            totalReadings: { $sum: 1 },
            validReadings: {
              $sum: { $cond: [{ $eq: ['$dataQuality.isValid', true] }, 1, 0] }
            },
            avgQualityScore: { $avg: '$dataQuality.qualityScore' },
            latestReading: { $max: '$timestamp' },
            oldestReading: { $min: '$timestamp' }
          }
        }
      ]);

      const result = stats[0] || {
        totalReadings: 0,
        validReadings: 0,
        avgQualityScore: 0,
        latestReading: null,
        oldestReading: null
      };

      return {
        totalReadings: result.totalReadings,
        validReadings: result.validReadings,
        avgQualityScore: Math.round(result.avgQualityScore * 100) / 100,
        latestReading: result.latestReading,
        oldestReading: result.oldestReading
      };
    } catch (error) {
      logger.error('Failed to get sensor data stats', { error, siteId, deviceId });
      throw error;
    }
  }

  /**
   * Convert sensor data to CSV format
   */
  private static convertToCSV(data: any[]): string {
    if (data.length === 0) return '';

    // Define CSV headers
    const headers = [
      'timestamp',
      'deviceId',
      'siteId',
      'waterLevel',
      'tiltPitch',
      'tiltRoll',
      'batteryVoltage',
      'batteryPercentage',
      'signalStrength',
      'networkType',
      'temperature',
      'humidity',
      'qualityScore',
      'isValid',
      'qualityFlags'
    ];

    // Convert data to CSV rows
    const rows = data.map(reading => [
      reading.timestamp,
      reading.deviceId,
      reading.siteId,
      reading.readings.waterLevel,
      reading.readings.tilt.pitch,
      reading.readings.tilt.roll,
      reading.readings.battery.voltage,
      reading.readings.battery.percentage,
      reading.readings.connectivity.signalStrength,
      reading.readings.connectivity.networkType,
      reading.readings.temperature || '',
      reading.readings.humidity || '',
      reading.dataQuality.qualityScore,
      reading.dataQuality.isValid,
      reading.dataQuality.flags.join(';')
    ]);

    // Combine headers and rows
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return csvContent;
  }
}