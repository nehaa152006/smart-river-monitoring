import { executeQuery } from '../../database/postgresql/connection';
import { Site, SiteCreateRequest, SiteUpdateRequest } from '../../types/sensor.types';
import { PaginationOptions, PaginatedResponse } from '../../types/api.types';

export class SiteModel {
  static async create(siteData: SiteCreateRequest): Promise<Site> {
    const query = `
      INSERT INTO sites (
        name, description, latitude, longitude, river_name, 
        normal_level, warning_threshold, danger_threshold, critical_threshold
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, name, description, latitude, longitude, river_name,
                normal_level, warning_threshold, danger_threshold, critical_threshold,
                is_active, created_at, updated_at
    `;
    
    const values = [
      siteData.name,
      siteData.description,
      siteData.latitude,
      siteData.longitude,
      siteData.riverName,
      siteData.normalLevel,
      siteData.warningThreshold,
      siteData.dangerThreshold,
      siteData.criticalThreshold
    ];
    
    const result = await executeQuery(query, values);
    return this.mapRow(result.rows[0]);
  }
  
  static async findById(id: string): Promise<Site | null> {
    const query = `
      SELECT id, name, description, latitude, longitude, river_name,
             normal_level, warning_threshold, danger_threshold, critical_threshold,
             is_active, created_at, updated_at
      FROM sites
      WHERE id = $1
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }
  
  static async update(id: string, siteData: SiteUpdateRequest): Promise<Site | null> {
    const fields = [];
    const values = [];
    let paramIndex = 1;
    
    if (siteData.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(siteData.name);
    }
    
    if (siteData.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(siteData.description);
    }
    
    if (siteData.latitude !== undefined) {
      fields.push(`latitude = $${paramIndex++}`);
      values.push(siteData.latitude);
    }
    
    if (siteData.longitude !== undefined) {
      fields.push(`longitude = $${paramIndex++}`);
      values.push(siteData.longitude);
    }
    
    if (siteData.riverName !== undefined) {
      fields.push(`river_name = $${paramIndex++}`);
      values.push(siteData.riverName);
    }
    
    if (siteData.normalLevel !== undefined) {
      fields.push(`normal_level = $${paramIndex++}`);
      values.push(siteData.normalLevel);
    }
    
    if (siteData.warningThreshold !== undefined) {
      fields.push(`warning_threshold = $${paramIndex++}`);
      values.push(siteData.warningThreshold);
    }
    
    if (siteData.dangerThreshold !== undefined) {
      fields.push(`danger_threshold = $${paramIndex++}`);
      values.push(siteData.dangerThreshold);
    }
    
    if (siteData.criticalThreshold !== undefined) {
      fields.push(`critical_threshold = $${paramIndex++}`);
      values.push(siteData.criticalThreshold);
    }
    
    if (siteData.isActive !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(siteData.isActive);
    }
    
    if (fields.length === 0) {
      return this.findById(id);
    }
    
    fields.push('updated_at = NOW()');
    values.push(id);
    
    const query = `
      UPDATE sites 
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, name, description, latitude, longitude, river_name,
                normal_level, warning_threshold, danger_threshold, critical_threshold,
                is_active, created_at, updated_at
    `;
    
    const result = await executeQuery(query, values);
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }
  
  static async delete(id: string): Promise<boolean> {
    const query = `
      UPDATE sites 
      SET is_active = false, updated_at = NOW()
      WHERE id = $1
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rowCount > 0;
  }
  
  static async findAll(pagination?: PaginationOptions, activeOnly: boolean = true): Promise<PaginatedResponse<Site>> {
    const limit = pagination?.limit || 10;
    const offset = pagination ? (pagination.page - 1) * pagination.limit : 0;
    const orderBy = pagination?.sortBy || 'created_at';
    const orderDirection = pagination?.sortOrder || 'desc';
    
    const whereClause = activeOnly ? 'WHERE is_active = true' : '';
    
    const countQuery = `SELECT COUNT(*) FROM sites ${whereClause}`;
    const dataQuery = `
      SELECT id, name, description, latitude, longitude, river_name,
             normal_level, warning_threshold, danger_threshold, critical_threshold,
             is_active, created_at, updated_at
      FROM sites
      ${whereClause}
      ORDER BY ${orderBy} ${orderDirection}
      LIMIT $1 OFFSET $2
    `;
    
    const [countResult, dataResult] = await Promise.all([
      executeQuery(countQuery),
      executeQuery(dataQuery, [limit, offset])
    ]);
    
    const total = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(total / limit);
    
    return {
      data: dataResult.rows.map(row => this.mapRow(row)),
      meta: {
        page: pagination?.page || 1,
        limit,
        total,
        totalPages
      }
    };
  }
  
  static async findByLocation(
    latitude: number, 
    longitude: number, 
    radiusKm: number = 10
  ): Promise<Site[]> {
    const query = `
      SELECT id, name, description, latitude, longitude, river_name,
             normal_level, warning_threshold, danger_threshold, critical_threshold,
             is_active, created_at, updated_at,
             (
               6371 * acos(
                 cos(radians($1)) * cos(radians(latitude)) * 
                 cos(radians(longitude) - radians($2)) + 
                 sin(radians($1)) * sin(radians(latitude))
               )
             ) AS distance
      FROM sites
      WHERE is_active = true
      HAVING distance < $3
      ORDER BY distance
    `;
    
    const result = await executeQuery(query, [latitude, longitude, radiusKm]);
    return result.rows.map(row => this.mapRow(row));
  }
  
  static async existsByName(name: string, excludeId?: string): Promise<boolean> {
    let query = 'SELECT id FROM sites WHERE LOWER(name) = LOWER($1)';
    const values = [name];
    
    if (excludeId) {
      query += ' AND id != $2';
      values.push(excludeId);
    }
    
    const result = await executeQuery(query, values);
    return result.rows.length > 0;
  }
  
  static async getStats(): Promise<{
    total: number;
    active: number;
    withThresholds: number;
  }> {
    const query = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active,
        COUNT(CASE WHEN warning_threshold IS NOT NULL THEN 1 END) as with_thresholds
      FROM sites
    `;
    
    const result = await executeQuery(query);
    return {
      total: parseInt(result.rows[0].total),
      active: parseInt(result.rows[0].active),
      withThresholds: parseInt(result.rows[0].with_thresholds)
    };
  }
  
  private static mapRow(row: any): Site {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      latitude: parseFloat(row.latitude),
      longitude: parseFloat(row.longitude),
      riverName: row.river_name,
      normalLevel: row.normal_level ? parseFloat(row.normal_level) : undefined,
      warningThreshold: row.warning_threshold ? parseFloat(row.warning_threshold) : undefined,
      dangerThreshold: row.danger_threshold ? parseFloat(row.danger_threshold) : undefined,
      criticalThreshold: row.critical_threshold ? parseFloat(row.critical_threshold) : undefined,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}