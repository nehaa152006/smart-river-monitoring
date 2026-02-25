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

// Alert Management Routes
router.post(
  '/',
  rateLimiter({ windowMs: 60000, max: 100 }),
  authenticate,
  authorize(['admin', 'operator', 'system']),
  validate(createAlertSchema),
  AlertController.createAlert
);

router.get(
  '/',
  rateLimiter({ windowMs: 60000, max: 200 }),
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  validate(alertQuerySchema, 'query'),
  AlertController.getAlerts
);

router.get(
  '/dashboard',
  rateLimiter({ windowMs: 60000, max: 100 }),
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  AlertController.getAlertDashboard
);

router.get(
  '/stats',
  rateLimiter({ windowMs: 60000, max: 100 }),
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  AlertController.getAlertStats
);

router.get(
  '/:id',
  authenticate,
  authorize(['admin', 'operator', 'viewer']),
  validate(uuidParamSchema, 'params'),
  AlertController.getAlert
);

router.put(
  '/:id/acknowledge',
  authenticate,
  authorize(['admin', 'operator']),
  validate(uuidParamSchema, 'params'),
  AlertController.acknowledgeAlert
);

router.put(
  '/:id/resolve',
  authenticate,
  authorize(['admin', 'operator']),
  validate(uuidParamSchema, 'params'),
  AlertController.resolveAlert
);

router.put(
  '/bulk-acknowledge',
  rateLimiter({ windowMs: 60000, max: 10 }),
  authenticate,
  authorize(['admin', 'operator']),
  validate(bulkAcknowledgeSchema),
  AlertController.bulkAcknowledgeAlerts
);

export default router;
