import { Request, Response } from 'express';
import { AlertService } from '../services/alert.service';
import { 
  AlertCreateRequest, 
  AlertConfigurationRequest,
  AlertQuery 
} from '../types/alert.types';
import { PaginationOptions } from '../types/api.types';
import { ApiResponse } from '../utils/response';
import { logger } from '../utils/logger';

export class AlertController {
  /**
   * Create a new alert
   * POST /api/alerts
   */
  static async createAlert(req: Request, res: Response): Promise<void> {
    try {
      const alertData: AlertCreateRequest = req.body;
      const alert = await AlertService.createAlert(alertData);
      
      ApiResponse.success(res, alert, 'Alert created successfully', 201);
    } catch (error) {
      logger.error('Error creating alert:', error);
      ApiResponse.error(res, 'Failed to create alert', 500);
    }
  }

  /**
   * Get alert by ID
   * GET /api/alerts/:id
   */
  static async getAlert(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const alert = await AlertService.getAlertById(id);
      
      if (!alert) {
        ApiResponse.error(res, 'Alert not found', 404);
        return;
      }
      
      ApiResponse.success(res, alert, 'Alert retrieved successfully');
    } catch (error) {
      logger.error('Error retrieving alert:', error);
      ApiResponse.error(res, 'Failed to retrieve alert', 500);
    }
  }

  /**
   * Get alerts with filters and pagination
   * GET /api/alerts
   */
  static async getAlerts(req: Request, res: Response): Promise<void> {
    try {
      const query: AlertQuery = {
        siteId: req.query.siteId as string,
        alertType: req.query.alertType as any,
        severity: req.query.severity as any,
        isAcknowledged: req.query.isAcknowledged ? req.query.isAcknowledged === 'true' : undefined,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined
      };

      const pagination: PaginationOptions = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 50,
        sortBy: req.query.sortBy as string || 'created_at',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc'
      };

      const result = await AlertService.getAlerts(query, pagination);
      ApiResponse.success(res, result, 'Alerts retrieved successfully');
    } catch (error) {
      logger.error('Error retrieving alerts:', error);
      ApiResponse.error(res, 'Failed to retrieve alerts', 500);
    }
  }

  /**
   * Acknowledge an alert
   * PUT /api/alerts/:id/acknowledge
   */
  static async acknowledgeAlert(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        ApiResponse.error(res, 'User not authenticated', 401);
        return;
      }

      const alert = await AlertService.acknowledgeAlert(id, userId);
      
      if (!alert) {
        ApiResponse.error(res, 'Alert not found or already acknowledged', 404);
        return;
      }
      
      ApiResponse.success(res, alert, 'Alert acknowledged successfully');
    } catch (error) {
      logger.error('Error acknowledging alert:', error);
      ApiResponse.error(res, 'Failed to acknowledge alert', 500);
    }
  }

  /**
   * Resolve an alert
   * PUT /api/alerts/:id/resolve
   */
  static async resolveAlert(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const alert = await AlertService.resolveAlert(id);
      
      if (!alert) {
        ApiResponse.error(res, 'Alert not found', 404);
        return;
      }
      
      ApiResponse.success(res, alert, 'Alert resolved successfully');
    } catch (error) {
      logger.error('Error resolving alert:', error);
      ApiResponse.error(res, 'Failed to resolve alert', 500);
    }
  }

  /**
   * Get active alerts for a site
   * GET /api/sites/:siteId/alerts/active
   */
  static async getActiveAlerts(req: Request, res: Response): Promise<void> {
    try {
      const { siteId } = req.params;
      const alerts = await AlertService.getActiveAlerts(siteId);
      
      ApiResponse.success(res, alerts, 'Active alerts retrieved successfully');
    } catch (error) {
      logger.error('Error retrieving active alerts:', error);
      ApiResponse.error(res, 'Failed to retrieve active alerts', 500);
    }
  }

  /**
   * Get alert statistics
   * GET /api/alerts/stats
   */
  static async getAlertStats(req: Request, res: Response): Promise<void> {
    try {
      const siteId = req.query.siteId as string;
      const stats = await AlertService.getAlertStats(siteId);
      
      ApiResponse.success(res, stats, 'Alert statistics retrieved successfully');
    } catch (error) {
      logger.error('Error retrieving alert statistics:', error);
      ApiResponse.error(res, 'Failed to retrieve alert statistics', 500);
    }
  }

  /**
   * Create alert configuration
   * POST /api/sites/:siteId/alert-configurations
   */
  static async createAlertConfiguration(req: Request, res: Response): Promise<void> {
    try {
      const { siteId } = req.params;
      const configData: AlertConfigurationRequest = req.body;
      
      const configuration = await AlertService.createAlertConfiguration(siteId, configData);
      
      ApiResponse.success(res, configuration, 'Alert configuration created successfully', 201);
    } catch (error) {
      logger.error('Error creating alert configuration:', error);
      ApiResponse.error(res, 'Failed to create alert configuration', 500);
    }
  }

  /**
   * Get alert configurations for a site
   * GET /api/sites/:siteId/alert-configurations
   */
  static async getAlertConfigurations(req: Request, res: Response): Promise<void> {
    try {
      const { siteId } = req.params;
      const configurations = await AlertService.getAlertConfigurations(siteId);
      
      ApiResponse.success(res, configurations, 'Alert configurations retrieved successfully');
    } catch (error) {
      logger.error('Error retrieving alert configurations:', error);
      ApiResponse.error(res, 'Failed to retrieve alert configurations', 500);
    }
  }

  /**
   * Update alert configuration
   * PUT /api/alert-configurations/:id
   */
  static async updateAlertConfiguration(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const configData: Partial<AlertConfigurationRequest> = req.body;
      
      const configuration = await AlertService.updateAlertConfiguration(id, configData);
      
      if (!configuration) {
        ApiResponse.error(res, 'Alert configuration not found', 404);
        return;
      }
      
      ApiResponse.success(res, configuration, 'Alert configuration updated successfully');
    } catch (error) {
      logger.error('Error updating alert configuration:', error);
      ApiResponse.error(res, 'Failed to update alert configuration', 500);
    }
  }

  /**
   * Evaluate alerts for a site
   * POST /api/sites/:siteId/alerts/evaluate
   */
  static async evaluateAlerts(req: Request, res: Response): Promise<void> {
    try {
      const { siteId } = req.params;
      const deviceId = req.body.deviceId;
      
      const evaluations = await AlertService.evaluateAlerts(siteId, deviceId);
      
      ApiResponse.success(res, evaluations, 'Alert evaluations completed successfully');
    } catch (error) {
      logger.error('Error evaluating alerts:', error);
      ApiResponse.error(res, 'Failed to evaluate alerts', 500);
    }
  }

  /**
   * Check and trigger alerts for a site
   * POST /api/sites/:siteId/alerts/check
   */
  static async checkAlerts(req: Request, res: Response): Promise<void> {
    try {
      const { siteId } = req.params;
      const deviceId = req.body.deviceId;
      
      const triggeredAlerts = await AlertService.checkAlertConditions(siteId, deviceId);
      
      ApiResponse.success(res, {
        triggeredAlerts,
        count: triggeredAlerts.length
      }, 'Alert check completed successfully');
    } catch (error) {
      logger.error('Error checking alerts:', error);
      ApiResponse.error(res, 'Failed to check alerts', 500);
    }
  }

  /**
   * Bulk acknowledge alerts
   * PUT /api/alerts/bulk-acknowledge
   */
  static async bulkAcknowledgeAlerts(req: Request, res: Response): Promise<void> {
    try {
      const { alertIds } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        ApiResponse.error(res, 'User not authenticated', 401);
        return;
      }

      if (!Array.isArray(alertIds) || alertIds.length === 0) {
        ApiResponse.error(res, 'Alert IDs are required', 400);
        return;
      }

      const results = await Promise.allSettled(
        alertIds.map(id => AlertService.acknowledgeAlert(id, userId))
      );

      const successful = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      ApiResponse.success(res, {
        total: alertIds.length,
        successful,
        failed
      }, `Bulk acknowledge completed: ${successful} successful, ${failed} failed`);
    } catch (error) {
      logger.error('Error in bulk acknowledge alerts:', error);
      ApiResponse.error(res, 'Failed to bulk acknowledge alerts', 500);
    }
  }

  /**
   * Get alert summary dashboard
   * GET /api/alerts/dashboard
   */
  static async getAlertDashboard(req: Request, res: Response): Promise<void> {
    try {
      const siteId = req.query.siteId as string;
      
      const [stats, recentAlerts] = await Promise.all([
        AlertService.getAlertStats(siteId),
        AlertService.getAlerts(
          { siteId },
          { page: 1, limit: 10, sortBy: 'created_at', sortOrder: 'desc' }
        )
      ]);

      const dashboard = {
        statistics: stats,
        recentAlerts: recentAlerts.data,
        summary: {
          activePercentage: stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0,
          acknowledgedPercentage: stats.total > 0 ? Math.round((stats.acknowledged / stats.total) * 100) : 0,
          criticalCount: stats.bySeverity.critical || 0,
          highCount: stats.bySeverity.high || 0
        }
      };
      
      ApiResponse.success(res, dashboard, 'Alert dashboard retrieved successfully');
    } catch (error) {
      logger.error('Error retrieving alert dashboard:', error);
      ApiResponse.error(res, 'Failed to retrieve alert dashboard', 500);
    }
  }
}