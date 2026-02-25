import { Router } from 'express';
import { SitesController } from '../controllers/sites.controller';
import { authenticate, requireAdminOrOperator, requireAdmin, checkSitePermission } from '../middleware/auth.middleware';
import { validateBody, validateParams, validateQuery, commonParamSchemas } from '../middleware/validation.middleware';
import { siteValidationSchemas, queryValidationSchemas } from '../utils/validation';
import Joi from 'joi';

const router = Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Site:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         latitude:
 *           type: number
 *           minimum: -90
 *           maximum: 90
 *         longitude:
 *           type: number
 *           minimum: -180
 *           maximum: 180
 *         riverName:
 *           type: string
 *         normalLevel:
 *           type: number
 *         warningThreshold:
 *           type: number
 *         dangerThreshold:
 *           type: number
 *         criticalThreshold:
 *           type: number
 *         isActive:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * tags:
 *   name: Sites
 *   description: River monitoring site management
 */

/**
 * @swagger
 * /sites:
 *   get:
 *     summary: Get all monitoring sites
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: created_at
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *       - in: query
 *         name: includeInactive
 *         schema:
 *           type: boolean
 *           default: false
 *     responses:
 *       200:
 *         description: Sites retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/',
  authenticate,
  validateQuery(queryValidationSchemas.pagination),
  SitesController.getAllSites
);

/**
 * @swagger
 * /sites/stats:
 *   get:
 *     summary: Get site statistics
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/stats',
  authenticate,
  SitesController.getSiteStatistics
);

/**
 * @swagger
 * /sites/search/location:
 *   get:
 *     summary: Search sites by location
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: latitude
 *         required: true
 *         schema:
 *           type: number
 *           minimum: -90
 *           maximum: 90
 *       - in: query
 *         name: longitude
 *         required: true
 *         schema:
 *           type: number
 *           minimum: -180
 *           maximum: 180
 *       - in: query
 *         name: radius
 *         schema:
 *           type: number
 *           minimum: 0.1
 *           maximum: 1000
 *           default: 10
 *     responses:
 *       200:
 *         description: Sites found within radius
 *       400:
 *         description: Invalid coordinates
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/search/location',
  authenticate,
  validateQuery(Joi.object({
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    radius: Joi.number().min(0.1).max(1000).default(10)
  })),
  SitesController.searchSitesByLocation
);

/**
 * @swagger
 * /sites/calculate-distance:
 *   post:
 *     summary: Calculate distance between two sites
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - site1Id
 *               - site2Id
 *             properties:
 *               site1Id:
 *                 type: string
 *                 format: uuid
 *               site2Id:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       200:
 *         description: Distance calculated successfully
 *       400:
 *         description: Invalid site IDs
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Site not found
 */
router.post(
  '/calculate-distance',
  authenticate,
  validateBody(Joi.object({
    site1Id: Joi.string().guid({ version: 'uuidv4' }).required(),
    site2Id: Joi.string().guid({ version: 'uuidv4' }).required()
  })),
  SitesController.calculateDistance
);

/**
 * @swagger
 * /sites:
 *   post:
 *     summary: Create a new monitoring site
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - latitude
 *               - longitude
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 255
 *               description:
 *                 type: string
 *                 maxLength: 1000
 *               latitude:
 *                 type: number
 *                 minimum: -90
 *                 maximum: 90
 *               longitude:
 *                 type: number
 *                 minimum: -180
 *                 maximum: 180
 *               riverName:
 *                 type: string
 *                 maxLength: 255
 *               normalLevel:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               warningThreshold:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               dangerThreshold:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               criticalThreshold:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *     responses:
 *       201:
 *         description: Site created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       409:
 *         description: Site name already exists
 */
router.post(
  '/',
  authenticate,
  requireAdminOrOperator,
  validateBody(siteValidationSchemas.create),
  SitesController.createSite
);

/**
 * @swagger
 * /sites/{id}:
 *   get:
 *     summary: Get site by ID
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Site retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Site not found
 */
router.get(
  '/:id',
  authenticate,
  validateParams(commonParamSchemas.uuid),
  checkSitePermission('view'),
  SitesController.getSiteById
);

/**
 * @swagger
 * /sites/{id}:
 *   put:
 *     summary: Update site
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 255
 *               description:
 *                 type: string
 *                 maxLength: 1000
 *               latitude:
 *                 type: number
 *                 minimum: -90
 *                 maximum: 90
 *               longitude:
 *                 type: number
 *                 minimum: -180
 *                 maximum: 180
 *               riverName:
 *                 type: string
 *                 maxLength: 255
 *               normalLevel:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               warningThreshold:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               dangerThreshold:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               criticalThreshold:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 100
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Site updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Site not found
 *       409:
 *         description: Site name already exists
 */
router.put(
  '/:id',
  authenticate,
  validateParams(commonParamSchemas.uuid),
  checkSitePermission('edit'),
  validateBody(siteValidationSchemas.update),
  SitesController.updateSite
);

/**
 * @swagger
 * /sites/{id}:
 *   delete:
 *     summary: Delete site (soft delete)
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Site deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Site not found
 */
router.delete(
  '/:id',
  authenticate,
  validateParams(commonParamSchemas.uuid),
  checkSitePermission('delete'),
  SitesController.deleteSite
);

/**
 * @swagger
 * /sites/river/{riverName}:
 *   get:
 *     summary: Get sites by river name
 *     tags: [Sites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: riverName
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sites retrieved successfully
 *       401:
 *         description: Unauthorized
 *       501:
 *         description: Not implemented yet
 */
router.get(
  '/river/:riverName',
  authenticate,
  validateParams(Joi.object({
    riverName: Joi.string().min(2).max(255).required()
  })),
  validateQuery(queryValidationSchemas.pagination),
  SitesController.getSitesByRiver
);

export default router;
