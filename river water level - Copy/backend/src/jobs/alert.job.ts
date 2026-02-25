import cron from 'node-cron';
import { AlertService } from '../services/alert.service';
import { SiteModel } from '../models/postgresql/Site';
import { DeviceModel } from '../models/postgresql/Device';
import { NotificationHistoryModel } from '../models/postgresql/NotificationHistory';
import { logger } from '../utils/logger';
import { config } from '../config/env';
import { FirebaseService } from '../services/firebase.service';

export class AlertJob {
  private static isRunning = false;
  
  /**
   * Start alert monitoring job
   */
  static start(): void {
    if (!config.jobs.enabled) {
      logger.info('Alert jobs are disabled');
      return;
    }

    // Initialize Firebase service
    FirebaseService.initialize();
    
    logger.info('Starting alert monitoring jobs...');
    
    // Main alert checking job - runs every 5 minutes
    cron.schedule(config.jobs.intervals.alert, async () => {
      await this.checkAlerts();
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    // Notification retry job - runs every 10 minutes
    cron.schedule('0 */10 * * * *', async () => {
      await this.retryFailedNotifications();
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    // Alert cleanup job - runs daily at 3 AM
    cron.schedule('0 0 3 * * *', async () => {
      await this.cleanupOldAlerts();
    }, {
      scheduled: true,
      timezone: "UTC"
    });

    logger.info('Alert monitoring jobs started successfully');
  }

  /**
   * Check alert conditions for all active sites
   */
  private static async checkAlerts(): Promise<void> {
    if (this.isRunning) {
      logger.debug('Alert check already running, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      logger.debug('Starting alert condition check...');
      
      // Get all active sites
      const sites = await SiteModel.findAll({
        includeInactive: false,
        page: 1,
        limit: 1000
      });

      let totalAlertsTriggered = 0;
      const siteResults: Array<{
        siteId: string;
        siteName: string;
        alertsTriggered: number;
        error?: string;
      }> = [];

      // Check alerts for each site
      for (const site of sites.data) {
        try {
          logger.debug(`Checking alerts for site: ${site.name} (${site.id})`);
          
          const triggeredAlerts = await AlertService.checkAlertConditions(site.id);
          totalAlertsTriggered += triggeredAlerts.length;
          
          siteResults.push({
            siteId: site.id,
            siteName: site.name,
            alertsTriggered: triggeredAlerts.length
          });

          if (triggeredAlerts.length > 0) {
            logger.info(`Triggered ${triggeredAlerts.length} alerts for site ${site.name}`);
          }
          
        } catch (error) {
          logger.error(`Error checking alerts for site ${site.name}:`, error);
          siteResults.push({
            siteId: site.id,
            siteName: site.name,
            alertsTriggered: 0,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      const duration = Date.now() - startTime;
      logger.info(`Alert check completed in ${duration}ms. Checked ${sites.data.length} sites, triggered ${totalAlertsTriggered} alerts`);
      
      // Log summary if there were errors
      const errorCount = siteResults.filter(r => r.error).length;
      if (errorCount > 0) {
        logger.warn(`Alert check completed with ${errorCount} errors out of ${sites.data.length} sites`);
      }

    } catch (error) {
      logger.error('Error in alert checking job:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Retry failed notifications
   */
  private static async retryFailedNotifications(): Promise<void> {
    try {
      logger.debug('Starting notification retry job...');
      
      const failedNotifications = await NotificationHistoryModel.getFailedNotifications(3);
      
      if (failedNotifications.length === 0) {
        logger.debug('No failed notifications to retry');
        return;
      }

      logger.info(`Found ${failedNotifications.length} failed notifications to retry`);
      
      for (const notification of failedNotifications) {
        try {
          // Get the alert details
          const alert = await AlertService.getAlertById(notification.alertId);
          if (!alert) {
            logger.warn(`Alert ${notification.alertId} not found for retry notification ${notification.id}`);
            continue;
          }

          // Get alert configuration
          const configurations = await AlertService.getAlertConfigurations(alert.siteId);
          const matchingConfig = configurations.find(
            config => config.alertType === alert.alertType && config.isEnabled
          );

          if (!matchingConfig) {
            logger.warn(`No active configuration found for alert ${alert.id}, skipping retry`);
            continue;
          }

          // Retry the notification
          logger.info(`Retrying notification ${notification.id} for alert ${alert.id}`);
          
          // Import notification service dynamically to avoid circular dependencies
          const { NotificationService } = await import('../services/notification.service');
          const notificationService = new NotificationService();
          
          // Update retry count first
          await NotificationHistoryModel.incrementRetryCount(notification.id);
          
          // Attempt to resend
          await notificationService.sendAlertNotifications(alert, matchingConfig);
          
        } catch (error) {
          logger.error(`Error retrying notification ${notification.id}:`, error);
        }
      }

    } catch (error) {
      logger.error('Error in notification retry job:', error);
    }
  }

  /**
   * Clean up old alerts and notification history
   */
  private static async cleanupOldAlerts(): Promise<void> {
    try {
      logger.info('Starting alert cleanup job...');
      
      const [notificationCleaned, alertsCleaned] = await Promise.all([
        NotificationHistoryModel.cleanup(90), // Keep 90 days of notification history
        this.cleanupResolvedAlerts(180) // Keep 180 days of resolved alerts
      ]);

      logger.info(`Cleanup completed: ${notificationCleaned} notification records, ${alertsCleaned} resolved alerts`);
      
    } catch (error) {
      logger.error('Error in alert cleanup job:', error);
    }
  }

  /**
   * Clean up old resolved alerts
   */
  private static async cleanupResolvedAlerts(daysToKeep: number): Promise<number> {
    try {
      const { executeQuery } = await import('../database/postgresql/connection');
      
      const query = `
        DELETE FROM alerts 
        WHERE resolved_at IS NOT NULL 
          AND resolved_at < NOW() - INTERVAL '${daysToKeep} days'
      `;
      
      const result = await executeQuery(query);
      return result.rowCount || 0;
      
    } catch (error) {
      logger.error('Error cleaning up resolved alerts:', error);
      return 0;
    }
  }

  /**
   * Perform device health monitoring
   */
  static async checkDeviceHealth(): Promise<void> {
    try {
      logger.debug('Starting device health check...');
      
      // Get all active devices
      const devices = await DeviceModel.findAll({
        includeInactive: false,
        page: 1,
        limit: 1000
      });

      const offlineThreshold = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes
      let offlineDeviceCount = 0;

      for (const device of devices.data) {
        try {
          // Check if device hasn't sent data recently
          const isOffline = device.lastDataReceived && device.lastDataReceived < offlineThreshold;
          
          if (isOffline) {
            offlineDeviceCount++;
            
            // Create offline device alert
            await AlertService.createAlert({
              siteId: device.siteId,
              deviceId: device.id,
              alertType: 'device_offline',
              severity: 'high',
              title: 'Device Offline Alert',
              message: `Device ${device.deviceName} at ${device.siteName || 'Unknown Site'} has been offline for more than 30 minutes. Last data received: ${device.lastDataReceived?.toLocaleString() || 'Never'}.`
            });
          }
          
          // Check battery level if available
          if (device.metadata?.battery?.level !== undefined) {
            const batteryLevel = device.metadata.battery.level;
            
            if (batteryLevel < 20) {
              await AlertService.createAlert({
                siteId: device.siteId,
                deviceId: device.id,
                alertType: 'device_battery_low',
                severity: batteryLevel < 10 ? 'critical' : 'medium',
                title: 'Low Battery Alert',
                message: `Device ${device.deviceName} battery level is at ${batteryLevel}%. Please replace or charge the battery soon.`,
                triggeredValue: batteryLevel,
                thresholdValue: 20
              });
            }
          }
          
        } catch (error) {
          logger.error(`Error checking health for device ${device.id}:`, error);
        }
      }

      if (offlineDeviceCount > 0) {
        logger.warn(`Found ${offlineDeviceCount} offline devices out of ${devices.data.length} total devices`);
      } else {
        logger.debug(`All ${devices.data.length} devices are online`);
      }

    } catch (error) {
      logger.error('Error in device health check:', error);
    }
  }

  /**
   * Stop all alert jobs
   */
  static stop(): void {
    logger.info('Stopping alert monitoring jobs...');
    // Note: node-cron doesn't provide a direct way to stop individual scheduled tasks
    // This method is for future enhancement if needed
  }

  /**
   * Get job status
   */
  static getStatus(): {
    isRunning: boolean;
    enabled: boolean;
    intervals: typeof config.jobs.intervals;
  } {
    return {
      isRunning: this.isRunning,
      enabled: config.jobs.enabled,
      intervals: config.jobs.intervals
    };
  }
}