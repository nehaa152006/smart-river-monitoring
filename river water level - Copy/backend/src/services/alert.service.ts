import { AlertModel, AlertConfigurationModel } from '../models/postgresql/Alert';
import { SensorReadingModel } from '../models/mongodb/SensorReading';
import { NotificationService } from './notification.service';
import { 
  Alert, 
  AlertConfiguration, 
  AlertCreateRequest, 
  AlertConfigurationRequest, 
  AlertQuery,
  AlertEvaluation,
  AlertType,
  AlertSeverity,
  ComparisonOperator
} from '../types/alert.types';
import { PaginationOptions, PaginatedResponse } from '../types/api.types';
import { logger } from '../utils/logger';

export class AlertService {
  private static notificationService = new NotificationService();

  /**
   * Create a new alert and send notifications
   */
  static async createAlert(alertData: AlertCreateRequest): Promise<Alert> {
    try {
      const alert = await AlertModel.create(alertData);
      
      // Send notifications asynchronously
      this.sendAlertNotifications(alert).catch(error => {
        logger.error('Failed to send alert notifications:', error);
      });

      logger.info(`Alert created: ${alert.id} for site ${alert.siteId}`);
      return alert;
    } catch (error) {
      logger.error('Error creating alert:', error);
      throw error;
    }
  }

  /**
   * Get alert by ID
   */
  static async getAlertById(id: string): Promise<Alert | null> {
    return AlertModel.findById(id);
  }

  /**
   * Get alerts with filters and pagination
   */
  static async getAlerts(query: AlertQuery, pagination?: PaginationOptions): Promise<PaginatedResponse<Alert>> {
    return AlertModel.findAll(query, pagination);
  }

  /**
   * Acknowledge an alert
   */
  static async acknowledgeAlert(alertId: string, userId: string): Promise<Alert | null> {
    try {
      const alert = await AlertModel.acknowledge(alertId, userId);
      if (alert) {
        logger.info(`Alert acknowledged: ${alertId} by user ${userId}`);
      }
      return alert;
    } catch (error) {
      logger.error('Error acknowledging alert:', error);
      throw error;
    }
  }

  /**
   * Resolve an alert
   */
  static async resolveAlert(alertId: string): Promise<Alert | null> {
    try {
      const alert = await AlertModel.resolve(alertId);
      if (alert) {
        logger.info(`Alert resolved: ${alertId}`);
      }
      return alert;
    } catch (error) {
      logger.error('Error resolving alert:', error);
      throw error;
    }
  }

  /**
   * Get active alerts for a site
   */
  static async getActiveAlerts(siteId: string): Promise<Alert[]> {
    return AlertModel.getActiveAlerts(siteId);
  }

  /**
   * Get alert statistics
   */
  static async getAlertStats(siteId?: string) {
    return AlertModel.getStats(siteId);
  }

  /**
   * Create alert configuration
   */
  static async createAlertConfiguration(
    siteId: string, 
    configData: AlertConfigurationRequest
  ): Promise<AlertConfiguration> {
    try {
      const config = await AlertConfigurationModel.create({ ...configData, siteId });
      logger.info(`Alert configuration created for site ${siteId}: ${config.alertType}`);
      return config;
    } catch (error) {
      logger.error('Error creating alert configuration:', error);
      throw error;
    }
  }

  /**
   * Get alert configurations for a site
   */
  static async getAlertConfigurations(siteId: string): Promise<AlertConfiguration[]> {
    return AlertConfigurationModel.findBySiteId(siteId);
  }

  /**
   * Update alert configuration
   */
  static async updateAlertConfiguration(
    configId: string, 
    configData: Partial<AlertConfigurationRequest>
  ): Promise<AlertConfiguration | null> {
    try {
      const config = await AlertConfigurationModel.update(configId, configData);
      if (config) {
        logger.info(`Alert configuration updated: ${configId}`);
      }
      return config;
    } catch (error) {
      logger.error('Error updating alert configuration:', error);
      throw error;
    }
  }

  /**
   * Evaluate sensor readings against alert configurations
   */
  static async evaluateAlerts(siteId: string, deviceId?: string): Promise<AlertEvaluation[]> {
    try {
      const configurations = await AlertConfigurationModel.findBySiteId(siteId);
      const enabledConfigs = configurations.filter(config => config.isEnabled);

      if (enabledConfigs.length === 0) {
        return [];
      }

      // Get latest sensor readings
      const readings = deviceId 
        ? await SensorReadingModel.getLatestReading(deviceId)
        : await SensorReadingModel.getSensorData({ siteId, limit: 1 });

      if (!readings || (Array.isArray(readings) && readings.length === 0)) {
        logger.warn(`No sensor readings found for site ${siteId}${deviceId ? `, device ${deviceId}` : ''}`);
        return [];
      }

      const latestReading = Array.isArray(readings) ? readings[0] : readings;
      const evaluations: AlertEvaluation[] = [];

      for (const config of enabledConfigs) {
        const evaluation = await this.evaluateAlertCondition(latestReading, config);
        if (evaluation) {
          evaluations.push(evaluation);
        }
      }

      return evaluations;
    } catch (error) {
      logger.error('Error evaluating alerts:', error);
      throw error;
    }
  }

  /**
   * Check for alert conditions and trigger alerts if necessary
   */
  static async checkAlertConditions(siteId: string, deviceId?: string): Promise<Alert[]> {
    try {
      const evaluations = await this.evaluateAlerts(siteId, deviceId);
      const triggeredAlerts: Alert[] = [];

      for (const evaluation of evaluations) {
        if (evaluation.shouldTrigger) {
          // Check cooldown period
          const shouldCreateAlert = await this.shouldCreateAlert(evaluation);
          
          if (shouldCreateAlert) {
            const alertData: AlertCreateRequest = {
              siteId: evaluation.siteId,
              deviceId: evaluation.deviceId,
              alertType: evaluation.alertType,
              severity: evaluation.severity,
              title: this.generateAlertTitle(evaluation),
              message: this.generateAlertMessage(evaluation),
              triggeredValue: evaluation.currentValue,
              thresholdValue: evaluation.thresholdValue
            };

            const alert = await this.createAlert(alertData);
            triggeredAlerts.push(alert);
          }
        }
      }

      return triggeredAlerts;
    } catch (error) {
      logger.error('Error checking alert conditions:', error);
      throw error;
    }
  }

  /**
   * Send notifications for an alert
   */
  private static async sendAlertNotifications(alert: Alert): Promise<void> {
    try {
      const configurations = await AlertConfigurationModel.findBySiteId(alert.siteId);
      const matchingConfig = configurations.find(
        config => config.alertType === alert.alertType && config.isEnabled
      );

      if (!matchingConfig || matchingConfig.recipients.length === 0) {
        logger.warn(`No notification configuration found for alert ${alert.id}`);
        return;
      }

      await this.notificationService.sendAlertNotifications(alert, matchingConfig);
    } catch (error) {
      logger.error(`Failed to send notifications for alert ${alert.id}:`, error);
    }
  }

  /**
   * Evaluate alert condition for a sensor reading
   */
  private static async evaluateAlertCondition(
    reading: any, 
    config: AlertConfiguration
  ): Promise<AlertEvaluation | null> {
    let currentValue: number;
    let severity: AlertSeverity;

    // Extract the relevant value based on alert type
    switch (config.alertType) {
      case 'water_level_high':
      case 'water_level_low':
      case 'water_level_critical':
        currentValue = reading.measurements?.waterLevel;
        severity = config.alertType === 'water_level_critical' ? 'critical' : 'high';
        break;
      case 'flow_rate_abnormal':
        currentValue = reading.measurements?.flowRate;
        severity = 'medium';
        break;
      case 'device_battery_low':
        currentValue = reading.metadata?.battery?.level || 100;
        severity = 'low';
        break;
      case 'data_quality_poor':
        currentValue = reading.dataQuality?.score || 100;
        severity = 'medium';
        break;
      default:
        logger.warn(`Unsupported alert type for evaluation: ${config.alertType}`);
        return null;
    }

    if (currentValue === undefined || config.thresholdValue === undefined) {
      return null;
    }

    const shouldTrigger = this.evaluateCondition(
      currentValue, 
      config.thresholdValue, 
      config.comparisonOperator
    );

    return {
      siteId: config.siteId,
      deviceId: reading.deviceId,
      alertType: config.alertType,
      currentValue,
      thresholdValue: config.thresholdValue,
      comparisonOperator: config.comparisonOperator,
      shouldTrigger,
      severity
    };
  }

  /**
   * Evaluate condition based on operator
   */
  private static evaluateCondition(
    currentValue: number, 
    thresholdValue: number, 
    operator: ComparisonOperator
  ): boolean {
    switch (operator) {
      case 'gt':
        return currentValue > thresholdValue;
      case 'gte':
        return currentValue >= thresholdValue;
      case 'lt':
        return currentValue < thresholdValue;
      case 'lte':
        return currentValue <= thresholdValue;
      case 'eq':
        return currentValue === thresholdValue;
      case 'neq':
        return currentValue !== thresholdValue;
      default:
        return false;
    }
  }

  /**
   * Check if an alert should be created (considering cooldown)
   */
  private static async shouldCreateAlert(evaluation: AlertEvaluation): Promise<boolean> {
    try {
      // Get configurations to check cooldown
      const configurations = await AlertConfigurationModel.findBySiteId(evaluation.siteId);
      const config = configurations.find(c => c.alertType === evaluation.alertType);
      
      if (!config) return true;

      // Check if there's a recent alert of the same type within cooldown period
      const cooldownDate = new Date(Date.now() - (config.cooldownMinutes * 60 * 1000));
      const recentAlerts = await AlertModel.findAll({
        siteId: evaluation.siteId,
        alertType: evaluation.alertType,
        startDate: cooldownDate
      });

      return recentAlerts.data.length === 0;
    } catch (error) {
      logger.error('Error checking alert cooldown:', error);
      return true; // Default to creating alert on error
    }
  }

  /**
   * Generate alert title
   */
  private static generateAlertTitle(evaluation: AlertEvaluation): string {
    const typeLabels: Record<AlertType, string> = {
      'water_level_high': 'High Water Level Alert',
      'water_level_low': 'Low Water Level Alert',
      'water_level_critical': 'Critical Water Level Alert',
      'flow_rate_abnormal': 'Abnormal Flow Rate Alert',
      'device_offline': 'Device Offline Alert',
      'device_battery_low': 'Low Battery Alert',
      'sensor_malfunction': 'Sensor Malfunction Alert',
      'data_quality_poor': 'Poor Data Quality Alert',
      'connectivity_issues': 'Connectivity Issues Alert',
      'weather_warning': 'Weather Warning',
      'maintenance_required': 'Maintenance Required',
      'flood_warning': 'Flood Warning',
      'drought_warning': 'Drought Warning'
    };

    return typeLabels[evaluation.alertType] || 'System Alert';
  }

  /**
   * Generate alert message
   */
  private static generateAlertMessage(evaluation: AlertEvaluation): string {
    const { alertType, currentValue, thresholdValue, comparisonOperator } = evaluation;
    
    const operatorText = {
      'gt': 'exceeds',
      'gte': 'equals or exceeds',
      'lt': 'falls below',
      'lte': 'equals or falls below',
      'eq': 'equals',
      'neq': 'does not equal'
    }[comparisonOperator];

    const unitMap: Record<string, string> = {
      'water_level_high': 'm',
      'water_level_low': 'm',
      'water_level_critical': 'm',
      'flow_rate_abnormal': 'm³/s',
      'device_battery_low': '%',
      'data_quality_poor': '%'
    };

    const unit = unitMap[alertType] || '';
    
    return `${alertType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} detected. ` +
           `Current value: ${currentValue}${unit}, Threshold: ${thresholdValue}${unit}. ` +
           `The current reading ${operatorText} the configured threshold.`;
  }
}