import { Response } from 'express';
import { AuthenticatedRequest, ApiResponse, PaginationOptions } from '../types/api.types';
import { SiteCreateRequest, SiteUpdateRequest } from '../types/sensor.types';
import { SitesService } from '../services/sites.service';
import { createApiError } from '../middleware/error-handler.middleware';
import { logger } from '../utils/logger';

export class SitesController {
  /**
   * Create a new monitoring site
   * POST /api/sites
   */
  static createSite = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const siteData: SiteCreateRequest = req.body;
      
      const site = await SitesService.createSite(siteData);
      
      const response: ApiResponse = {
        success: true,
        message: 'Site created successfully',
        data: site
      };
      
      res.status(201).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Get all sites with pagination
   * GET /api/sites
   */
  static getAllSites = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const pagination: PaginationOptions = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        sortBy: req.query.sortBy as string || 'created_at',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc'
      };

      const includeInactive = req.query.includeInactive === 'true';
      
      const sites = await SitesService.getAllSites(pagination, includeInactive);
      
      const response: ApiResponse = {
        success: true,
        message: 'Sites retrieved successfully',
        data: sites.data,
        meta: sites.meta
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Get site by ID
   * GET /api/sites/:id
   */
  static getSiteById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      
      const site = await SitesService.getSiteById(id);
      
      const response: ApiResponse = {
        success: true,
        message: 'Site retrieved successfully',
        data: site
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Update site
   * PUT /api/sites/:id
   */
  static updateSite = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const updateData: SiteUpdateRequest = req.body;
      
      const updatedSite = await SitesService.updateSite(id, updateData);
      
      const response: ApiResponse = {
        success: true,
        message: 'Site updated successfully',
        data: updatedSite
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Delete site
   * DELETE /api/sites/:id
   */
  static deleteSite = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      
      await SitesService.deleteSite(id);
      
      const response: ApiResponse = {
        success: true,
        message: 'Site deleted successfully'
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Search sites by location
   * GET /api/sites/search/location
   */
  static searchSitesByLocation = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const latitude = parseFloat(req.query.latitude as string);
      const longitude = parseFloat(req.query.longitude as string);
      const radiusKm = parseFloat(req.query.radius as string) || 10;

      // Validate coordinates
      if (!SitesService.validateCoordinates(latitude, longitude)) {
        throw createApiError('Invalid coordinates provided', 400);
      }

      if (isNaN(latitude) || isNaN(longitude)) {
        throw createApiError('Latitude and longitude are required', 400);
      }

      const sites = await SitesService.findSitesByLocation(latitude, longitude, radiusKm);
      
      const response: ApiResponse = {
        success: true,
        message: `Sites found within ${radiusKm}km radius`,
        data: sites
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Get site statistics
   * GET /api/sites/stats
   */
  static getSiteStatistics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const stats = await SitesService.getSiteStatistics();
      
      const response: ApiResponse = {
        success: true,
        message: 'Site statistics retrieved successfully',
        data: stats
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Calculate distance between two sites
   * POST /api/sites/calculate-distance
   */
  static calculateDistance = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { site1Id, site2Id } = req.body;

      if (!site1Id || !site2Id) {
        throw createApiError('Both site IDs are required', 400);
      }

      // Get both sites
      const [site1, site2] = await Promise.all([
        SitesService.getSiteById(site1Id),
        SitesService.getSiteById(site2Id)
      ]);

      // Calculate distance
      const distance = SitesService.calculateDistance(
        site1.latitude,
        site1.longitude,
        site2.latitude,
        site2.longitude
      );

      const response: ApiResponse = {
        success: true,
        message: 'Distance calculated successfully',
        data: {
          site1: { id: site1.id, name: site1.name },
          site2: { id: site2.id, name: site2.name },
          distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
          unit: 'km'
        }
      };
      
      res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Get sites by river name
   * GET /api/sites/river/:riverName
   */
  static getSitesByRiver = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { riverName } = req.params;
      
      const pagination: PaginationOptions = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        sortBy: req.query.sortBy as string || 'created_at',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc'
      };

      // This would need to be implemented in the SiteModel
      // For now, we'll throw a not implemented error
      throw createApiError('River-based search not implemented yet', 501);

      // TODO: Implement in SiteModel and SitesService
      // const sites = await SitesService.getSitesByRiver(riverName, pagination);
      
      // const response: ApiResponse = {
      //   success: true,
      //   message: `Sites on river ${riverName} retrieved successfully`,
      //   data: sites.data,
      //   meta: sites.meta
      // };
      
      // res.status(200).json(response);
    } catch (error) {
      throw error;
    }
  };
}