import { SensorReadingModel } from '../models/mongodb/SensorReading';
import { AlertModel } from '../models/postgresql/Alert';
import { SiteModel } from '../models/postgresql/Site';
import { DeviceModel } from '../models/postgresql/Device';
import { FirebaseService } from './firebase.service';
import { logger } from '../utils/logger';
import { Parser } from 'json2csv';

interface TimeSeriesPoint {
  timestamp: Date;
  value: number;
  quality?: number;
}

interface AggregationOptions {
  siteId?: string;
  deviceId?: string;
  startDate: Date;
  endDate: Date;
  interval: 'hour' | 'day' | 'week' | 'month';
  metrics: string[];
}

interface AnalyticsReport {
  period: {
    start: Date;
    end: Date;
  };
  sites: Array<{
    siteId: string;
    siteName: string;
    metrics: {
      waterLevel?: {
        avg: number;
        min: number;
        max: number;
        current: number;
        trend: 'rising' | 'falling' | 'stable';
      };
      temperature?: {
        avg: number;
        min: number;
        max: number;
        current: number;
      };
      flowRate?: {
        avg: number;
        min: number;
        max: number;
        current: number;
      };
      dataQuality?: {
        avg: number;
        min: number;
        max: number;
      };
    };
    alerts: {
      total: number;
      critical: number;
      high: number;
      medium: number;
      low: number;
      acknowledged: number;
      resolved: number;
    };
    devices: {
      total: number;
      active: number;
      offline: number;
      batteryLow: number;
    };
  }>;
  summary: {
    totalSites: number;
    totalDevices: number;
    totalReadings: number;
    totalAlerts: number;
    averageDataQuality: number;
    systemHealth: 'excellent' | 'good' | 'fair' | 'poor';
  };
}

export class AnalyticsService {
  /**
   * Generate comprehensive analytics report
   */
  static async generateReport(options: {
    siteIds?: string[];
    startDate: Date;
    endDate: Date;
    includeDeviceMetrics?: boolean;
    includeAlertMetrics?: boolean;
    includeDataQuality?: boolean;
  }): Promise<AnalyticsReport> {
    try {
      logger.info('Generating analytics report', { options });

      const sites = options.siteIds?.length 
        ? await this.getSitesByIds(options.siteIds)
        : await this.getAllActiveSites();

      const siteAnalytics = await Promise.all(
        sites.map(site => this.analyzeSite(site.id, options))
      );

      const summary = this.calculateSummary(siteAnalytics);

      const report: AnalyticsReport = {
        period: {
          start: options.startDate,
          end: options.endDate
        },
        sites: siteAnalytics.map((analytics, index) => ({
          siteId: sites[index].id,
          siteName: sites[index].name,
          ...analytics
        })),
        summary
      };

      // Cache report in Firebase for dashboard
      await this.cacheReport(report);

      logger.info('Analytics report generated successfully', { 
        sitesCount: sites.length,
        totalReadings: summary.totalReadings 
      });

      return report;
    } catch (error) {
      logger.error('Error generating analytics report:', error);
      throw error;
    }
  }

  /**
   * Get time series data for visualization
   */
  static async getTimeSeries(options: AggregationOptions): Promise<{
    [metric: string]: TimeSeriesPoint[];
  }> {
    try {
      const results: { [metric: string]: TimeSeriesPoint[] } = {};

      for (const metric of options.metrics) {
        const data = await SensorReadingModel.aggregate([
          {
            $match: {
              ...(options.siteId && { siteId: options.siteId }),
              ...(options.deviceId && { deviceId: options.deviceId }),
              timestamp: {
                $gte: options.startDate,
                $lte: options.endDate
              }
            }
          },
          {
            $group: {
              _id: this.getTimeGrouping(options.interval),
              avgValue: { $avg: `$measurements.${metric}` },
              minValue: { $min: `$measurements.${metric}` },
              maxValue: { $max: `$measurements.${metric}` },
              count: { $sum: 1 },
              avgQuality: { $avg: '$dataQuality.score' }
            }
          },
          {
            $sort: { '_id': 1 }
          }
        ]);

        results[metric] = data.map(point => ({
          timestamp: this.reconstructTimestamp(point._id, options.interval),
          value: point.avgValue || 0,
          quality: point.avgQuality
        }));
      }

      return results;
    } catch (error) {
      logger.error('Error getting time series data:', error);
      throw error;
    }
  }

  /**
   * Get water level statistics
   */
  static async getWaterLevelStats(siteId: string, days: number = 30): Promise<{
    current: number;
    average: number;
    minimum: number;
    maximum: number;
    trend: 'rising' | 'falling' | 'stable';
    variance: number;
    percentile95: number;
    percentile5: number;
    dataPoints: number;
  }> {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const stats = await SensorReadingModel.aggregate([
        {
          $match: {
            siteId,
            timestamp: { $gte: startDate, $lte: endDate },
            'measurements.waterLevel': { $exists: true, $ne: null }
          }
        },
        {
          $group: {
            _id: null,
            avg: { $avg: '$measurements.waterLevel' },
            min: { $min: '$measurements.waterLevel' },
            max: { $max: '$measurements.waterLevel' },
            count: { $sum: 1 },
            values: { $push: '$measurements.waterLevel' }
          }
        }
      ]);

      if (stats.length === 0) {
        throw new Error('No water level data found for the specified period');
      }

      const stat = stats[0];
      
      // Get current (latest) reading
      const latestReading = await SensorReadingModel.getLatestReading(siteId);
      const current = latestReading?.measurements?.waterLevel || 0;

      // Calculate trend (compare last 24 hours with previous 24 hours)
      const trend = await this.calculateWaterLevelTrend(siteId);

      // Calculate variance and percentiles
      const values = stat.values.sort((a: number, b: number) => a - b);
      const variance = this.calculateVariance(values, stat.avg);
      const percentile95 = this.getPercentile(values, 95);
      const percentile5 = this.getPercentile(values, 5);

      return {
        current,
        average: stat.avg,
        minimum: stat.min,
        maximum: stat.max,
        trend,
        variance,
        percentile95,
        percentile5,
        dataPoints: stat.count
      };
    } catch (error) {
      logger.error('Error getting water level statistics:', error);
      throw error;
    }
  }

  /**
   * Export data to CSV
   */
  static async exportToCSV(options: {
    siteIds?: string[];
    startDate: Date;
    endDate: Date;
    metrics: string[];
    includeMetadata?: boolean;
  }): Promise<string> {
    try {
      const query: any = {
        timestamp: {
          $gte: options.startDate,
          $lte: options.endDate
        }
      };

      if (options.siteIds?.length) {
        query.siteId = { $in: options.siteIds };
      }

      const readings = await SensorReadingModel.getSensorData({
        ...query,
        limit: 50000 // Prevent memory issues
      });

      const csvData = readings.map(reading => {
        const row: any = {
          timestamp: reading.timestamp.toISOString(),
          siteId: reading.siteId,
          deviceId: reading.deviceId
        };

        // Add requested metrics
        options.metrics.forEach(metric => {
          if (reading.measurements && reading.measurements[metric] !== undefined) {
            row[metric] = reading.measurements[metric];
          }
        });

        // Add data quality
        if (reading.dataQuality) {
          row.qualityScore = reading.dataQuality.score;
          row.qualityFlags = reading.dataQuality.flags?.join(';') || '';
        }

        // Add metadata if requested
        if (options.includeMetadata && reading.metadata) {
          Object.keys(reading.metadata).forEach(key => {
            row[`metadata_${key}`] = reading.metadata[key];
          });
        }

        return row;
      });

      const fields = Object.keys(csvData[0] || {});
      const parser = new Parser({ fields });
      return parser.parse(csvData);
    } catch (error) {
      logger.error('Error exporting to CSV:', error);
      throw error;
    }
  }

  /**
   * Get alert analytics
   */
  static async getAlertAnalytics(siteId?: string, days: number = 30): Promise<{
    total: number;
    bySeverity: Record<string, number>;
    byType: Record<string, number>;
    responseTime: {
      average: number; // minutes
      median: number;
      fastest: number;
      slowest: number;
    };
    resolutionRate: number; // percentage
    topAlertTypes: Array<{ type: string; count: number }>;
  }> {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const stats = await AlertModel.getStats(siteId);
      
      // Get response time statistics (time to acknowledgment)
      const responseTimeQuery = `
        SELECT 
          EXTRACT(EPOCH FROM (acknowledged_at - created_at)) / 60 as response_minutes
        FROM alerts 
        WHERE acknowledged_at IS NOT NULL 
          AND created_at >= $1 
          ${siteId ? 'AND site_id = $2' : ''}
        ORDER BY response_minutes
      `;

      const { executeQuery } = await import('../database/postgresql/connection');
      const params = [startDate];
      if (siteId) params.push(siteId);
      
      const responseTimeResult = await executeQuery(responseTimeQuery, params);
      const responseTimes = responseTimeResult.rows.map(row => row.response_minutes);

      const responseTime = {
        average: responseTimes.length ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length : 0,
        median: this.getMedian(responseTimes),
        fastest: responseTimes.length ? Math.min(...responseTimes) : 0,
        slowest: responseTimes.length ? Math.max(...responseTimes) : 0
      };

      const resolutionRate = stats.total > 0 ? ((stats.total - stats.active) / stats.total) * 100 : 0;

      const topAlertTypes = Object.entries(stats.byType)
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      return {
        total: stats.total,
        bySeverity: stats.bySeverity,
        byType: stats.byType,
        responseTime,
        resolutionRate,
        topAlertTypes
      };
    } catch (error) {
      logger.error('Error getting alert analytics:', error);
      throw error;
    }
  }

  /**
   * Get system health metrics
   */
  static async getSystemHealth(): Promise<{
    overall: 'excellent' | 'good' | 'fair' | 'poor';
    components: {
      database: 'healthy' | 'degraded' | 'down';
      devices: 'healthy' | 'degraded' | 'down';
      dataIngestion: 'healthy' | 'degraded' | 'down';
      alerting: 'healthy' | 'degraded' | 'down';
    };
    metrics: {
      activeSites: number;
      activeDevices: number;
      offlineDevices: number;
      dataIngestionRate: number; // readings per hour
      avgDataQuality: number;
      activeAlerts: number;
    };
  }> {
    try {
      const [siteStats, deviceStats, alertStats] = await Promise.all([
        SiteModel.getStatistics(),
        DeviceModel.getStatistics(),
        AlertModel.getStats()
      ]);

      // Calculate data ingestion rate (last 24 hours)
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const ingestionStats = await SensorReadingModel.aggregate([
        {
          $match: {
            timestamp: { $gte: yesterday }
          }
        },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            avgQuality: { $avg: '$dataQuality.score' }
          }
        }
      ]);

      const dataIngestionRate = ingestionStats[0]?.count || 0;
      const avgDataQuality = ingestionStats[0]?.avgQuality || 0;

      // Assess component health
      const components = {
        database: 'healthy' as const, // Would check actual DB health
        devices: deviceStats.offline > deviceStats.total * 0.2 ? 'degraded' as const : 'healthy' as const,
        dataIngestion: dataIngestionRate < 100 ? 'degraded' as const : 'healthy' as const, // Less than 100 readings/day
        alerting: alertStats.active > 50 ? 'degraded' as const : 'healthy' as const
      };

      // Calculate overall health
      const healthScores = Object.values(components).map(status => {
        switch (status) {
          case 'healthy': return 100;
          case 'degraded': return 70;
          case 'down': return 0;
          default: return 50;
        }
      });

      const overallScore = healthScores.reduce((a, b) => a + b, 0) / healthScores.length;
      
      let overall: 'excellent' | 'good' | 'fair' | 'poor';
      if (overallScore >= 95) overall = 'excellent';
      else if (overallScore >= 80) overall = 'good';
      else if (overallScore >= 60) overall = 'fair';
      else overall = 'poor';

      return {
        overall,
        components,
        metrics: {
          activeSites: siteStats.active,
          activeDevices: deviceStats.active,
          offlineDevices: deviceStats.offline,
          dataIngestionRate,
          avgDataQuality,
          activeAlerts: alertStats.active
        }
      };
    } catch (error) {
      logger.error('Error getting system health:', error);
      throw error;
    }
  }

  // Private helper methods

  private static async analyzeSite(siteId: string, options: any): Promise<any> {
    const endDate = options.endDate;
    const startDate = options.startDate;

    // Get sensor data metrics
    const metricsPromise = SensorReadingModel.aggregate([
      {
        $match: {
          siteId,
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: null,
          avgWaterLevel: { $avg: '$measurements.waterLevel' },
          minWaterLevel: { $min: '$measurements.waterLevel' },
          maxWaterLevel: { $max: '$measurements.waterLevel' },
          avgTemp: { $avg: '$measurements.temperature' },
          minTemp: { $min: '$measurements.temperature' },
          maxTemp: { $max: '$measurements.temperature' },
          avgFlow: { $avg: '$measurements.flowRate' },
          minFlow: { $min: '$measurements.flowRate' },
          maxFlow: { $max: '$measurements.flowRate' },
          avgQuality: { $avg: '$dataQuality.score' },
          minQuality: { $min: '$dataQuality.score' },
          maxQuality: { $max: '$dataQuality.score' }
        }
      }
    ]);

    // Get latest reading for current values
    const latestPromise = SensorReadingModel.getLatestReading(siteId);

    // Get alert stats
    const alertStatsPromise = AlertModel.getStats(siteId);

    // Get device stats
    const deviceStatsPromise = DeviceModel.getStatistics(siteId);

    const [metrics, latest, alertStats, deviceStats] = await Promise.all([
      metricsPromise,
      latestPromise,
      alertStatsPromise,
      deviceStatsPromise
    ]);

    const metric = metrics[0] || {};
    const trend = await this.calculateWaterLevelTrend(siteId);

    return {
      metrics: {
        waterLevel: metric.avgWaterLevel ? {
          avg: metric.avgWaterLevel,
          min: metric.minWaterLevel,
          max: metric.maxWaterLevel,
          current: latest?.measurements?.waterLevel || 0,
          trend
        } : undefined,
        temperature: metric.avgTemp ? {
          avg: metric.avgTemp,
          min: metric.minTemp,
          max: metric.maxTemp,
          current: latest?.measurements?.temperature || 0
        } : undefined,
        flowRate: metric.avgFlow ? {
          avg: metric.avgFlow,
          min: metric.minFlow,
          max: metric.maxFlow,
          current: latest?.measurements?.flowRate || 0
        } : undefined,
        dataQuality: metric.avgQuality ? {
          avg: metric.avgQuality,
          min: metric.minQuality,
          max: metric.maxQuality
        } : undefined
      },
      alerts: {
        total: alertStats.total,
        critical: alertStats.bySeverity.critical || 0,
        high: alertStats.bySeverity.high || 0,
        medium: alertStats.bySeverity.medium || 0,
        low: alertStats.bySeverity.low || 0,
        acknowledged: alertStats.acknowledged,
        resolved: alertStats.total - alertStats.active
      },
      devices: {
        total: deviceStats.total,
        active: deviceStats.active,
        offline: deviceStats.offline,
        batteryLow: deviceStats.batteryLow || 0
      }
    };
  }

  private static calculateSummary(siteAnalytics: any[]): any {
    const summary = {
      totalSites: siteAnalytics.length,
      totalDevices: siteAnalytics.reduce((sum, site) => sum + site.devices.total, 0),
      totalReadings: 0, // Would need separate query
      totalAlerts: siteAnalytics.reduce((sum, site) => sum + site.alerts.total, 0),
      averageDataQuality: 0,
      systemHealth: 'good' as const
    };

    const qualityScores = siteAnalytics
      .filter(site => site.metrics.dataQuality?.avg)
      .map(site => site.metrics.dataQuality.avg);

    if (qualityScores.length > 0) {
      summary.averageDataQuality = qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length;
    }

    // Determine system health based on various factors
    const offlineDevices = siteAnalytics.reduce((sum, site) => sum + site.devices.offline, 0);
    const offlineRatio = summary.totalDevices > 0 ? offlineDevices / summary.totalDevices : 0;
    
    if (offlineRatio > 0.3 || summary.averageDataQuality < 70) {
      summary.systemHealth = 'poor';
    } else if (offlineRatio > 0.15 || summary.averageDataQuality < 85) {
      summary.systemHealth = 'fair';
    } else if (summary.averageDataQuality > 95 && offlineRatio < 0.05) {
      summary.systemHealth = 'excellent';
    }

    return summary;
  }

  private static async cacheReport(report: AnalyticsReport): Promise<void> {
    try {
      const reportId = `${report.period.start.toISOString()}_${report.period.end.toISOString()}`;
      
      await FirebaseService.getFirestore()?.collection('analytics').doc(reportId).set({
        ...report,
        createdAt: new Date(),
        type: 'comprehensive_report'
      });
    } catch (error) {
      logger.error('Error caching analytics report:', error);
    }
  }

  private static async getSitesByIds(siteIds: string[]): Promise<Array<{ id: string; name: string }>> {
    // Implementation would fetch sites by IDs
    const sites = await SiteModel.findAll({ siteIds, page: 1, limit: 1000 });
    return sites.data.map(site => ({ id: site.id, name: site.name }));
  }

  private static async getAllActiveSites(): Promise<Array<{ id: string; name: string }>> {
    const sites = await SiteModel.findAll({ includeInactive: false, page: 1, limit: 1000 });
    return sites.data.map(site => ({ id: site.id, name: site.name }));
  }

  private static async calculateWaterLevelTrend(siteId: string): Promise<'rising' | 'falling' | 'stable'> {
    // Compare average of last 6 hours with previous 6 hours
    const now = new Date();
    const sixHoursAgo = new Date(now.getTime() - 6 * 60 * 60 * 1000);
    const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);

    const [recent, previous] = await Promise.all([
      SensorReadingModel.aggregate([
        {
          $match: {
            siteId,
            timestamp: { $gte: sixHoursAgo, $lte: now },
            'measurements.waterLevel': { $exists: true }
          }
        },
        { $group: { _id: null, avg: { $avg: '$measurements.waterLevel' } } }
      ]),
      SensorReadingModel.aggregate([
        {
          $match: {
            siteId,
            timestamp: { $gte: twelveHoursAgo, $lt: sixHoursAgo },
            'measurements.waterLevel': { $exists: true }
          }
        },
        { $group: { _id: null, avg: { $avg: '$measurements.waterLevel' } } }
      ])
    ]);

    const recentAvg = recent[0]?.avg || 0;
    const previousAvg = previous[0]?.avg || 0;
    const difference = recentAvg - previousAvg;
    const threshold = 0.05; // 5cm threshold

    if (Math.abs(difference) < threshold) return 'stable';
    return difference > 0 ? 'rising' : 'falling';
  }

  private static getTimeGrouping(interval: string): any {
    switch (interval) {
      case 'hour':
        return {
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' },
          day: { $dayOfMonth: '$timestamp' },
          hour: { $hour: '$timestamp' }
        };
      case 'day':
        return {
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' },
          day: { $dayOfMonth: '$timestamp' }
        };
      case 'week':
        return {
          year: { $year: '$timestamp' },
          week: { $week: '$timestamp' }
        };
      case 'month':
        return {
          year: { $year: '$timestamp' },
          month: { $month: '$timestamp' }
        };
      default:
        return null;
    }
  }

  private static reconstructTimestamp(grouped: any, interval: string): Date {
    switch (interval) {
      case 'hour':
        return new Date(grouped.year, grouped.month - 1, grouped.day, grouped.hour);
      case 'day':
        return new Date(grouped.year, grouped.month - 1, grouped.day);
      case 'week':
        // Convert week number back to date (approximate)
        const jan1 = new Date(grouped.year, 0, 1);
        const weekStart = new Date(jan1.getTime() + (grouped.week - 1) * 7 * 24 * 60 * 60 * 1000);
        return weekStart;
      case 'month':
        return new Date(grouped.year, grouped.month - 1, 1);
      default:
        return new Date();
    }
  }

  private static calculateVariance(values: number[], mean: number): number {
    if (values.length === 0) return 0;
    const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
    return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / values.length;
  }

  private static getPercentile(sortedValues: number[], percentile: number): number {
    if (sortedValues.length === 0) return 0;
    const index = (percentile / 100) * (sortedValues.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    
    if (lower === upper) {
      return sortedValues[lower];
    }
    
    const weight = index - lower;
    return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
  }

  private static getMedian(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    
    if (sorted.length % 2 === 0) {
      return (sorted[middle - 1] + sorted[middle]) / 2;
    }
    
    return sorted[middle];
  }
}