import { SiteModel } from '../models/postgresql/Site';
import { Site, SiteCreateRequest, SiteUpdateRequest } from '../types/sensor.types';
import { PaginationOptions, PaginatedResponse } from '../types/api.types';
import { logger } from '../utils/logger';
import { createApiError } from '../middleware/error-handler.middleware';

export class SitesService {
  /**
   * Create a new monitoring site
   */
  static async createSite(siteData: SiteCreateRequest): Promise<Site> {
    try {
      // Check if site with same name already exists
      const existingSite = await SiteModel.existsByName(siteData.name);
      if (existingSite) {
        throw createApiError('A site with this name already exists', 409);
      }

      // Create the site
      const site = await SiteModel.create(siteData);
      
      logger.info('Site created successfully', { 
        siteId: site.id, 
        siteName: site.name,
        location: { lat: site.latitude, lng: site.longitude }
      });

      return site;
    } catch (error) {
      logger.error('Failed to create site', { error, siteData });
      throw error;
    }
  }

  /**
   * Get site by ID
   */
  static async getSiteById(id: string): Promise<Site> {
    try {
      const site = await SiteModel.findById(id);
      
      if (!site) {
        throw createApiError('Site not found', 404);
      }

      return site;
    } catch (error) {
      if (error.statusCode === 404) {
        throw error;
      }
      logger.error('Failed to get site', { error, siteId: id });
      throw error;
    }
  }

  /**
   * Get all sites with pagination
   */
  static async getAllSites(
    pagination?: PaginationOptions,
    includeInactive: boolean = false
  ): Promise<PaginatedResponse<Site>> {
    try {
      const sites = await SiteModel.findAll(pagination, !includeInactive);
      
      logger.debug('Sites retrieved', { 
        count: sites.data.length, 
        total: sites.meta.total,
        page: sites.meta.page 
      });

      return sites;
    } catch (error) {
      logger.error('Failed to get sites', { error });
      throw error;
    }
  }

  /**
   * Update site
   */
  static async updateSite(id: string, updateData: SiteUpdateRequest): Promise<Site> {
    try {
      // Check if site exists
      const existingSite = await SiteModel.findById(id);
      if (!existingSite) {
        throw createApiError('Site not found', 404);
      }

      // Check if name is being changed and if new name already exists
      if (updateData.name && updateData.name !== existingSite.name) {
        const nameExists = await SiteModel.existsByName(updateData.name, id);
        if (nameExists) {
          throw createApiError('A site with this name already exists', 409);
        }
      }

      // Update the site
      const updatedSite = await SiteModel.update(id, updateData);
      
      if (!updatedSite) {
        throw createApiError('Failed to update site', 500);
      }

      logger.info('Site updated successfully', { 
        siteId: id, 
        updatedFields: Object.keys(updateData)
      });

      return updatedSite;
    } catch (error) {
      if (error.statusCode) {
        throw error;
      }
      logger.error('Failed to update site', { error, siteId: id, updateData });
      throw error;
    }
  }

  /**
   * Delete (deactivate) site
   */
  static async deleteSite(id: string): Promise<boolean> {
    try {
      // Check if site exists
      const existingSite = await SiteModel.findById(id);
      if (!existingSite) {
        throw createApiError('Site not found', 404);
      }

      // Soft delete the site
      const deleted = await SiteModel.delete(id);
      
      if (!deleted) {
        throw createApiError('Failed to delete site', 500);
      }

      logger.info('Site deleted successfully', { siteId: id });

      return deleted;
    } catch (error) {
      if (error.statusCode) {
        throw error;
      }
      logger.error('Failed to delete site', { error, siteId: id });
      throw error;
    }
  }

  /**
   * Search sites by location (within radius)
   */
  static async findSitesByLocation(
    latitude: number, 
    longitude: number, 
    radiusKm: number = 10
  ): Promise<Site[]> {
    try {
      const sites = await SiteModel.findByLocation(latitude, longitude, radiusKm);
      
      logger.debug('Sites found by location', { 
        latitude, 
        longitude, 
        radiusKm, 
        count: sites.length 
      });

      return sites;
    } catch (error) {
      logger.error('Failed to search sites by location', { 
        error, 
        latitude, 
        longitude, 
        radiusKm 
      });
      throw error;
    }
  }

  /**
   * Get site statistics
   */
  static async getSiteStatistics(): Promise<{
    total: number;
    active: number;
    withThresholds: number;
  }> {
    try {
      const stats = await SiteModel.getStats();
      
      logger.debug('Site statistics retrieved', stats);

      return stats;
    } catch (error) {
      logger.error('Failed to get site statistics', { error });
      throw error;
    }
  }

  /**
   * Validate site coordinates
   */
  static validateCoordinates(latitude: number, longitude: number): boolean {
    return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  static calculateDistance(
    lat1: number, 
    lon1: number, 
    lat2: number, 
    lon2: number
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c; // Distance in kilometers
  }

  private static toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}