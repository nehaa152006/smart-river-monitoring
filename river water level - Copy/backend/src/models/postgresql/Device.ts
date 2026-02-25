import { executeQuery } from '../../database/postgresql/connection';
import { Device, DeviceCreateRequest, DeviceUpdateRequest } from '../../types/sensor.types';
import { PaginationOptions, PaginatedResponse } from '../../types/api.types';

export class DeviceModel {
  static async create(deviceData: DeviceCreateRequest): Promise<Device> {
    const query = `
      INSERT INTO devices (
        site_id, device_name, device_type, serial_number, firmware_version,
        installation_date, calibration_offset, tilt_baseline_pitch, tilt_baseline_roll
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, site_id, device_name, device_type, serial_number, firmware_version,
                installation_date, calibration_offset, tilt_baseline_pitch, tilt_baseline_roll,
                is_active, created_at, updated_at
    `;
    
    const values = [
      deviceData.siteId,
      deviceData.deviceName,
      deviceData.deviceType || 'water_level_sensor',
      deviceData.serialNumber,
      deviceData.firmwareVersion,
      deviceData.installationDate,
      deviceData.calibrationOffset || 0,
      deviceData.tiltBaselinePitch || 0,
      deviceData.tiltBaselineRoll || 0
    ];
    
    const result = await executeQuery(query, values);
    return this.mapRow(result.rows[0]);
  }
  
  static async findById(id: string): Promise<Device | null> {
    const query = `
      SELECT id, site_id, device_name, device_type, serial_number, firmware_version,
             installation_date, calibration_offset, tilt_baseline_pitch, tilt_baseline_roll,
             is_active, created_at, updated_at
      FROM devices
      WHERE id = $1
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }
  
  static async findBySiteId(siteId: string, activeOnly: boolean = true): Promise<Device[]> {
    let query = `
      SELECT id, site_id, device_name, device_type, serial_number, firmware_version,
             installation_date, calibration_offset, tilt_baseline_pitch, tilt_baseline_roll,
             is_active, created_at, updated_at
      FROM devices
      WHERE site_id = $1
    `;
    
    if (activeOnly) {
      query += ' AND is_active = true';
    }
    
    query += ' ORDER BY created_at DESC';
    
    const result = await executeQuery(query, [siteId]);
    return result.rows.map(row => this.mapRow(row));
  }
  
  static async update(id: string, deviceData: DeviceUpdateRequest): Promise<Device | null> {
    const fields = [];
    const values = [];
    let paramIndex = 1;
    
    if (deviceData.deviceName !== undefined) {
      fields.push(`device_name = $${paramIndex++}`);
      values.push(deviceData.deviceName);
    }
    
    if (deviceData.deviceType !== undefined) {
      fields.push(`device_type = $${paramIndex++}`);
      values.push(deviceData.deviceType);
    }
    
    if (deviceData.serialNumber !== undefined) {
      fields.push(`serial_number = $${paramIndex++}`);
      values.push(deviceData.serialNumber);
    }
    
    if (deviceData.firmwareVersion !== undefined) {
      fields.push(`firmware_version = $${paramIndex++}`);
      values.push(deviceData.firmwareVersion);
    }
    
    if (deviceData.installationDate !== undefined) {
      fields.push(`installation_date = $${paramIndex++}`);
      values.push(deviceData.installationDate);
    }
    
    if (deviceData.calibrationOffset !== undefined) {
      fields.push(`calibration_offset = $${paramIndex++}`);
      values.push(deviceData.calibrationOffset);
    }
    
    if (deviceData.tiltBaselinePitch !== undefined) {
      fields.push(`tilt_baseline_pitch = $${paramIndex++}`);
      values.push(deviceData.tiltBaselinePitch);
    }
    
    if (deviceData.tiltBaselineRoll !== undefined) {
      fields.push(`tilt_baseline_roll = $${paramIndex++}`);
      values.push(deviceData.tiltBaselineRoll);
    }
    
    if (deviceData.isActive !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(deviceData.isActive);
    }
    
    if (fields.length === 0) {
      return this.findById(id);
    }
    
    fields.push('updated_at = NOW()');
    values.push(id);
    
    const query = `
      UPDATE devices 
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, site_id, device_name, device_type, serial_number, firmware_version,
                installation_date, calibration_offset, tilt_baseline_pitch, tilt_baseline_roll,
                is_active, created_at, updated_at
    `;
    
    const result = await executeQuery(query, values);
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }
  
  static async delete(id: string): Promise<boolean> {
    const query = `
      UPDATE devices 
      SET is_active = false, updated_at = NOW()
      WHERE id = $1
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rowCount > 0;
  }
  
  static async findAll(pagination?: PaginationOptions, activeOnly: boolean = true): Promise<PaginatedResponse<Device>> {
    const limit = pagination?.limit || 10;
    const offset = pagination ? (pagination.page - 1) * pagination.limit : 0;
    const orderBy = pagination?.sortBy || 'created_at';
    const orderDirection = pagination?.sortOrder || 'desc';
    
    const whereClause = activeOnly ? 'WHERE is_active = true' : '';
    
    const countQuery = `SELECT COUNT(*) FROM devices ${whereClause}`;
    const dataQuery = `
      SELECT d.id, d.site_id, d.device_name, d.device_type, d.serial_number, d.firmware_version,
             d.installation_date, d.calibration_offset, d.tilt_baseline_pitch, d.tilt_baseline_roll,
             d.is_active, d.created_at, d.updated_at,
             s.name as site_name
      FROM devices d
      LEFT JOIN sites s ON d.site_id = s.id
      ${whereClause}
      ORDER BY d.${orderBy} ${orderDirection}
      LIMIT $1 OFFSET $2
    `;
    
    const [countResult, dataResult] = await Promise.all([
      executeQuery(countQuery),
      executeQuery(dataQuery, [limit, offset])
    ]);
    
    const total = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(total / limit);
    
    return {
      data: dataResult.rows.map(row => ({
        ...this.mapRow(row),
        siteName: row.site_name // Additional field for convenience
      })),
      meta: {
        page: pagination?.page || 1,
        limit,
        total,
        totalPages
      }
    };
  }
  
  static async existsBySerialNumber(serialNumber: string, excludeId?: string): Promise<boolean> {
    let query = 'SELECT id FROM devices WHERE serial_number = $1';
    const values = [serialNumber];
    
    if (excludeId) {
      query += ' AND id != $2';
      values.push(excludeId);
    }
    
    const result = await executeQuery(query, values);
    return result.rows.length > 0;
  }
  
  static async getDeviceWithSiteInfo(id: string): Promise<(Device & { siteName: string; siteLocation: { latitude: number; longitude: number } }) | null> {
    const query = `
      SELECT d.id, d.site_id, d.device_name, d.device_type, d.serial_number, d.firmware_version,
             d.installation_date, d.calibration_offset, d.tilt_baseline_pitch, d.tilt_baseline_roll,
             d.is_active, d.created_at, d.updated_at,
             s.name as site_name, s.latitude, s.longitude
      FROM devices d
      LEFT JOIN sites s ON d.site_id = s.id
      WHERE d.id = $1
    `;
    
    const result = await executeQuery(query, [id]);
    if (!result.rows[0]) return null;
    
    const row = result.rows[0];
    return {
      ...this.mapRow(row),
      siteName: row.site_name,
      siteLocation: {
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude)
      }
    };
  }
  
  static async getStats(): Promise<{
    total: number;
    active: number;
    byType: Record<string, number>;
  }> {
    const queries = [
      'SELECT COUNT(*) as total FROM devices',
      'SELECT COUNT(*) as active FROM devices WHERE is_active = true',
      'SELECT device_type, COUNT(*) as count FROM devices WHERE is_active = true GROUP BY device_type'
    ];
    
    const [totalResult, activeResult, typeResult] = await Promise.all(
      queries.map(query => executeQuery(query))
    );
    
    const byType: Record<string, number> = {};
    typeResult.rows.forEach(row => {
      byType[row.device_type] = parseInt(row.count);
    });
    
    return {
      total: parseInt(totalResult.rows[0].total),
      active: parseInt(activeResult.rows[0].active),
      byType
    };
  }
  
  private static mapRow(row: any): Device {
    return {
      id: row.id,
      siteId: row.site_id,
      deviceName: row.device_name,
      deviceType: row.device_type,
      serialNumber: row.serial_number,
      firmwareVersion: row.firmware_version,
      installationDate: row.installation_date,
      calibrationOffset: parseFloat(row.calibration_offset) || 0,
      tiltBaselinePitch: parseFloat(row.tilt_baseline_pitch) || 0,
      tiltBaselineRoll: parseFloat(row.tilt_baseline_roll) || 0,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}