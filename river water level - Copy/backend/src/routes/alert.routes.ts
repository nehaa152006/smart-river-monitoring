import express from 'express';
import { AlertController } from '../controllers/alert.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/authorization.middleware';
import { validate } from '../middleware/validation.middleware';
import { rateLimiter } from '../middleware/rateLimiter.middleware';
import {
  createAlertSchema,
  createAlertConfigurationSchema,
  updateAlertConfigurationSchema,
  alertQuerySchema,
  bulkAcknowledgeSchema,
  alertEvaluationSchema,
  uuidParamSchema
} from '../validation/alert.validation';

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Alert:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique alert identifier
 *         siteId:
 *           type: string
 *           format: uuid
 *           description: Associated site ID
 *         deviceId:
 *           type: string
 *           format: uuid
 *           description: Associated device ID (optional)
 *         alertType:
 *           type: string
 *           enum: [water_level_high, water_level_low, water_level_critical, flow_rate_abnormal, device_offline, device_battery_low, sensor_malfunction, data_quality_poor, connectivity_issues, weather_warning, maintenance_required, flood_warning, drought_warning]
 *           description: Type of alert
 *         severity:
 *           type: string
 *           enum: [low, medium, high, critical]
 *           description: Alert severity level
 *         title:
 *           type: string
 *           description: Alert title
 *         message:
 *           type: string
 *           description: Detailed alert message
 *         triggeredValue:
 *           type: number
 *           description: Value that triggered the alert
 *         thresholdValue:
 *           type: number
 *           description: Threshold value for the alert
 *         isAcknowledged:
 *           type: boolean
 *           description: Whether alert has been acknowledged
 *         acknowledgedBy:
 *           type: string
 *           format: uuid
 *           description: User ID who acknowledged the alert
 *         acknowledgedAt:
 *           type: string
 *           format: date-time
 *           description: When alert was acknowledged
 *         resolvedAt:
 *           type: string
 *           format: date-time
 *           description: When alert was resolved
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Alert creation timestamp
 * 
 *     AlertConfiguration:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         siteId:
 *           type: string
 *           format: uuid
 *         alertType:
 *           type: string
 *           enum: [water_level_high, water_level_low, water_level_critical, flow_rate_abnormal, device_offline, device_battery_low, sensor_malfunction, data_quality_poor, connectivity_issues, weather_warning, maintenance_required, flood_warning, drought_warning]
 *         thresholdValue:
 *           type: number
 *         comparisonOperator:
 *           type: string
 *           enum: [gt, lt, gte, lte, eq, neq]
 *         isEnabled:
 *           type: boolean
 *         notificationMethods:
 *           type: array
 *           items:
 *             type: string
 *             enum: [email, sms, push, webhook, in_app]
 *         recipients:
 *           type: array
 *           items:
 *             type: string
 *         cooldownMinutes:
 *           type: integer
 *           minimum: 0
 *           maximum: 10080
 */

/**
 * @swagger
 * /api/alerts:
 *   post:
 *     summary: Create a new alert
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - siteId
 *               - alertType
 *               - severity
 *               - title
 *               - message
 *             properties:
 *               siteId:
 *                 type: string
 *                 format: uuid
 *               deviceId:
 *                 type: string
 *                 format: uuid
 *               alertType:
 *                 type: string
 *                 enum: [water_level_high, water_level_low, water_level_critical, flow_rate_abnormal, device_offline, device_battery_low, sensor_malfunction, data_quality_poor, connectivity_issues, weather_warning, maintenance_required, flood_warning, drought_warning]
 *               severity:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *               title:
 *                 type: string
 *                 maxLength: 255
 *               message:
 *                 type: string
 *                 maxLength: 2000
 *               triggeredValue:
 *                 type: number
 *               thresholdValue:
 *                 type: number
 *     responses:
 *       201:
 *         description: Alert created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Alert'
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post(
  '/',
  rateLimiter({ windowMs: 60000, max: 100 }), // 100 requests per minute
  authenticate,
  authorize(['admin', 'operator', 'system']),
  validate(createAlertSchema),
  AlertController.createAlert
);

/**
 * @swagger
 * /api/alerts:
 *   get:
 *     summary: Get alerts with filtering and pagination
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by site ID
 *       - in: query
 *         name: alertType
 *         schema:
 *           type: string
 *           enum: [water_level_high, water_level_low, water_level_critical, flow_rate_abnormal, device_offline, device_battery_low, sensor_malfunction, data_quality_poor, connectivity_issues, weather_warning, maintenance_required, flood_warning, drought_warning]
 *         description: Filter by alert type
 *       - in: query
 *         name: severity
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         description: Filter by severity
 *       - in: query
 *         name: isAcknowledged
 *         schema:
 *           type: boolean
 *         description: Filter by acknowledgment status
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter alerts from this date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter alerts until this date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Items per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [created_at, severity, alert_type, is_acknowledged]
 *           default: created_at
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Alerts retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Alert'
 *                 meta:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 */
router.get(
  '/',
  rateLimiter({ windowMs: 60000, max: 200 }),
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  validate(alertQuerySchema, 'query'),
  AlertController.getAlerts
);

/**
 * @swagger
 * /api/alerts/dashboard:
 *   get:
 *     summary: Get alert dashboard summary
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by site ID
 *     responses:
 *       200:
 *         description: Alert dashboard data retrieved successfully
 */
router.get(
  '/dashboard',
  rateLimiter({ windowMs: 60000, max: 100 }),
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  AlertController.getAlertDashboard
);

/**
 * @swagger
 * /api/alerts/stats:
 *   get:
 *     summary: Get alert statistics
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by site ID
 *     responses:
 *       200:
 *         description: Alert statistics retrieved successfully
 */
router.get(
  '/stats',
  rateLimiter({ windowMs: 60000, max: 100 }),
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  AlertController.getAlertStats
);

/**
 * @swagger
 * /api/alerts/{id}:
 *   get:
 *     summary: Get alert by ID
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Alert ID
 *     responses:
 *       200:
 *         description: Alert retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Alert'
 *       404:
 *         description: Alert not found
 */
router.get(
  '/:id',
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  validate(uuidParamSchema, 'params'),
  AlertController.getAlert
);

/**
 * @swagger
 * /api/alerts/{id}/acknowledge:
 *   put:
 *     summary: Acknowledge an alert
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Alert ID
 *     responses:
 *       200:
 *         description: Alert acknowledged successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Alert'
 *       404:
 *         description: Alert not found or already acknowledged
 */
router.put(
  '/:id/acknowledge',
  authenticate,
  authorize(['admin', 'operator']),
  validate(uuidParamSchema, 'params'),
  AlertController.acknowledgeAlert
);

/**
 * @swagger
 * /api/alerts/{id}/resolve:
 *   put:
 *     summary: Resolve an alert
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Alert ID
 *     responses:
 *       200:
 *         description: Alert resolved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Alert'
 *       404:
 *         description: Alert not found
 */
router.put(
  '/:id/resolve',
  authenticate,
  authorize(['admin', 'operator']),
  validate(uuidParamSchema, 'params'),
  AlertController.resolveAlert
);

/**
 * @swagger
 * /api/alerts/bulk-acknowledge:
 *   put:
 *     summary: Bulk acknowledge alerts
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - alertIds
 *             properties:
 *               alertIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *                 minItems: 1
 *                 maxItems: 100
 *                 description: Array of alert IDs to acknowledge
 *     responses:
 *       200:
 *         description: Bulk acknowledge completed
 */
router.put(
  '/bulk-acknowledge',
  rateLimiter({ windowMs: 60000, max: 10 }), // 10 requests per minute for bulk operations
  authenticate,
  authorize(['admin', 'operator']),
  validate(bulkAcknowledgeSchema),
  AlertController.bulkAcknowledgeAlerts
);

// Alert Configuration Routes

/**
 * @swagger
 * /api/sites/{siteId}/alert-configurations:
 *   post:
 *     summary: Create alert configuration for a site
 *     tags: [Alert Configurations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: siteId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Site ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - alertType
 *               - comparisonOperator
 *             properties:
 *               alertType:
 *                 type: string
 *                 enum: [water_level_high, water_level_low, water_level_critical, flow_rate_abnormal, device_offline, device_battery_low, sensor_malfunction, data_quality_poor, connectivity_issues, weather_warning, maintenance_required, flood_warning, drought_warning]
 *               thresholdValue:
 *                 type: number
 *               comparisonOperator:
 *                 type: string
 *                 enum: [gt, lt, gte, lte, eq, neq]
 *               isEnabled:
 *                 type: boolean
 *                 default: true
 *               notificationMethods:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [email, sms, push, webhook, in_app]
 *               recipients:
 *                 type: array
 *                 items:
 *                   type: string
 *               cooldownMinutes:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 10080
 *                 default: 60
 *     responses:
 *       201:
 *         description: Alert configuration created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AlertConfiguration'
 */
router.post(
  '/sites/:siteId/alert-configurations',
  rateLimiter({ windowMs: 60000, max: 50 }),
  authenticate,
  authorize(['admin', 'operator']),
  validate(uuidParamSchema, 'params'),
  validate(createAlertConfigurationSchema),
  AlertController.createAlertConfiguration
);

/**
 * @swagger
 * /api/sites/{siteId}/alert-configurations:
 *   get:
 *     summary: Get alert configurations for a site
 *     tags: [Alert Configurations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: siteId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Site ID
 *     responses:
 *       200:
 *         description: Alert configurations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/AlertConfiguration'
 */
router.get(
  '/sites/:siteId/alert-configurations',
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  validate(uuidParamSchema, 'params'),
  AlertController.getAlertConfigurations
);

/**
 * @swagger
 * /api/sites/{siteId}/alerts/active:
 *   get:
 *     summary: Get active alerts for a site
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: siteId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Site ID
 *     responses:
 *       200:
 *         description: Active alerts retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Alert'
 */
router.get(
  '/sites/:siteId/alerts/active',
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  validate(uuidParamSchema, 'params'),
  AlertController.getActiveAlerts
);

/**
 * @swagger
 * /api/sites/{siteId}/alerts/evaluate:
 *   post:
 *     summary: Evaluate alert conditions for a site
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: siteId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Site ID
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deviceId:
 *                 type: string
 *                 format: uuid
 *                 description: Optional device ID to evaluate
 *     responses:
 *       200:
 *         description: Alert evaluation completed successfully
 */
router.post(
  '/sites/:siteId/alerts/evaluate',
  rateLimiter({ windowMs: 60000, max: 30 }),
  authenticate,
  authorize(['admin', 'operator', 'system']),
  validate(uuidParamSchema, 'params'),
  validate(alertEvaluationSchema),
  AlertController.evaluateAlerts
);

/**
 * @swagger
 * /api/sites/{siteId}/alerts/check:
 *   post:
 *     summary: Check and trigger alerts for a site
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: siteId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Site ID
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deviceId:
 *                 type: string
 *                 format: uuid
 *                 description: Optional device ID to check
 *     responses:
 *       200:
 *         description: Alert check completed successfully
 */
router.post(
  '/sites/:siteId/alerts/check',
  rateLimiter({ windowMs: 60000, max: 20 }),
  authenticate,
  authorize(['admin', 'operator', 'system']),
  validate(uuidParamSchema, 'params'),
  validate(alertEvaluationSchema),
  AlertController.checkAlerts
);

/**
 * @swagger
 * /api/alert-configurations/{id}:
 *   put:
 *     summary: Update alert configuration
 *     tags: [Alert Configurations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Alert configuration ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               thresholdValue:
 *                 type: number
 *               comparisonOperator:
 *                 type: string
 *                 enum: [gt, lt, gte, lte, eq, neq]
 *               isEnabled:
 *                 type: boolean
 *               notificationMethods:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [email, sms, push, webhook, in_app]
 *               recipients:
 *                 type: array
 *                 items:
 *                   type: string
 *               cooldownMinutes:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 10080
 *     responses:
 *       200:
 *         description: Alert configuration updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AlertConfiguration'
 *       404:
 *         description: Alert configuration not found
 */
router.put(
  '/alert-configurations/:id',
  authenticate,
  authorize(['admin', 'operator']),
  validate(uuidParamSchema, 'params'),
  validate(updateAlertConfigurationSchema),
  AlertController.updateAlertConfiguration
);

export default router;