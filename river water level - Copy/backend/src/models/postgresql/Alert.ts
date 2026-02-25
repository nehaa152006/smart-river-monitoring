import { executeQuery, executeTransaction } from '../../database/postgresql/connection';
import { Alert, AlertConfiguration, AlertCreateRequest, AlertConfigurationRequest, AlertQuery } from '../../types/alert.types';
import { PaginationOptions, PaginatedResponse } from '../../types/api.types';

export class AlertModel {
  /**
   * Create a new alert
   */
  static async create(alertData: AlertCreateRequest): Promise<Alert> {
    const query = `
      INSERT INTO alerts (
        site_id, device_id, alert_type, severity, title, message, 
        triggered_value, threshold_value
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, site_id, device_id, alert_type, severity, title, message,
                triggered_value, threshold_value, is_acknowledged, acknowledged_by,
                acknowledged_at, resolved_at, created_at
    `;
    
    const values = [
      alertData.siteId,
      alertData.deviceId,
      alertData.alertType,
      alertData.severity,
      alertData.title,
      alertData.message,
      alertData.triggeredValue,
      alertData.thresholdValue
    ];
    
    const result = await executeQuery(query, values);
    return this.mapAlertRow(result.rows[0]);
  }

  /**
   * Get alert by ID
   */
  static async findById(id: string): Promise<Alert | null> {
    const query = `
      SELECT a.id, a.site_id, a.device_id, a.alert_type, a.severity, a.title, a.message,
             a.triggered_value, a.threshold_value, a.is_acknowledged, a.acknowledged_by,
             a.acknowledged_at, a.resolved_at, a.created_at,
             s.name as site_name,
             d.device_name
      FROM alerts a
      LEFT JOIN sites s ON a.site_id = s.id
      LEFT JOIN devices d ON a.device_id = d.id
      WHERE a.id = $1
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rows[0] ? {
      ...this.mapAlertRow(result.rows[0]),
      siteName: result.rows[0].site_name,
      deviceName: result.rows[0].device_name
    } : null;
  }

  /**
   * Get alerts with filters and pagination
   */
  static async findAll(query: AlertQuery, pagination?: PaginationOptions): Promise<PaginatedResponse<Alert>> {
    const limit = pagination?.limit || 50;
    const offset = pagination ? (pagination.page - 1) * pagination.limit : 0;
    const orderBy = pagination?.sortBy || 'created_at';
    const orderDirection = pagination?.sortOrder || 'desc';

    // Build WHERE clause
    const whereConditions = [];
    const queryParams: any[] = [];
    let paramIndex = 1;

    if (query.siteId) {
      whereConditions.push(`a.site_id = $${paramIndex++}`);
      queryParams.push(query.siteId);
    }

    if (query.alertType) {
      whereConditions.push(`a.alert_type = $${paramIndex++}`);
      queryParams.push(query.alertType);
    }

    if (query.severity) {
      whereConditions.push(`a.severity = $${paramIndex++}`);
      queryParams.push(query.severity);
    }

    if (query.isAcknowledged !== undefined) {
      whereConditions.push(`a.is_acknowledged = $${paramIndex++}`);
      queryParams.push(query.isAcknowledged);
    }

    if (query.startDate) {
      whereConditions.push(`a.created_at >= $${paramIndex++}`);
      queryParams.push(query.startDate);
    }

    if (query.endDate) {
      whereConditions.push(`a.created_at <= $${paramIndex++}`);
      queryParams.push(query.endDate);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(*) FROM alerts a ${whereClause}
    `;

    const dataQuery = `
      SELECT a.id, a.site_id, a.device_id, a.alert_type, a.severity, a.title, a.message,
             a.triggered_value, a.threshold_value, a.is_acknowledged, a.acknowledged_by,
             a.acknowledged_at, a.resolved_at, a.created_at,
             s.name as site_name,
             d.device_name,
             u.first_name || ' ' || u.last_name as acknowledged_by_name
      FROM alerts a
      LEFT JOIN sites s ON a.site_id = s.id
      LEFT JOIN devices d ON a.device_id = d.id
      LEFT JOIN users u ON a.acknowledged_by = u.id
      ${whereClause}
      ORDER BY a.${orderBy} ${orderDirection}
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;

    queryParams.push(limit, offset);

    const [countResult, dataResult] = await Promise.all([
      executeQuery(countQuery, queryParams.slice(0, -2)), // Remove limit/offset for count
      executeQuery(dataQuery, queryParams)
    ]);

    const total = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(total / limit);

    return {
      data: dataResult.rows.map(row => ({
        ...this.mapAlertRow(row),
        siteName: row.site_name,
        deviceName: row.device_name,
        acknowledgedByName: row.acknowledged_by_name
      })),
      meta: {
        page: pagination?.page || 1,
        limit,
        total,
        totalPages
      }
    };
  }

  /**
   * Acknowledge an alert
   */
  static async acknowledge(alertId: string, userId: string): Promise<Alert | null> {
    const query = `
      UPDATE alerts 
      SET is_acknowledged = true, acknowledged_by = $1, acknowledged_at = NOW()
      WHERE id = $2 AND is_acknowledged = false
      RETURNING id, site_id, device_id, alert_type, severity, title, message,
                triggered_value, threshold_value, is_acknowledged, acknowledged_by,
                acknowledged_at, resolved_at, created_at
    `;
    
    const result = await executeQuery(query, [userId, alertId]);
    return result.rows[0] ? this.mapAlertRow(result.rows[0]) : null;
  }

  /**
   * Resolve an alert
   */
  static async resolve(alertId: string): Promise<Alert | null> {
    const query = `
      UPDATE alerts 
      SET resolved_at = NOW()
      WHERE id = $1
      RETURNING id, site_id, device_id, alert_type, severity, title, message,
                triggered_value, threshold_value, is_acknowledged, acknowledged_by,
                acknowledged_at, resolved_at, created_at
    `;
    
    const result = await executeQuery(query, [alertId]);
    return result.rows[0] ? this.mapAlertRow(result.rows[0]) : null;
  }

  /**
   * Get active alerts for a site
   */
  static async getActiveAlerts(siteId: string): Promise<Alert[]> {
    const query = `
      SELECT id, site_id, device_id, alert_type, severity, title, message,
             triggered_value, threshold_value, is_acknowledged, acknowledged_by,
             acknowledged_at, resolved_at, created_at
      FROM alerts
      WHERE site_id = $1 AND resolved_at IS NULL
      ORDER BY created_at DESC
    `;
    
    const result = await executeQuery(query, [siteId]);
    return result.rows.map(row => this.mapAlertRow(row));
  }

  /**
   * Get alert statistics
   */
  static async getStats(siteId?: string): Promise<{
    total: number;
    active: number;
    acknowledged: number;
    bySeverity: Record<string, number>;
    byType: Record<string, number>;
  }> {
    const whereClause = siteId ? 'WHERE site_id = $1' : '';
    const params = siteId ? [siteId] : [];

    const queries = [
      `SELECT COUNT(*) as total FROM alerts ${whereClause}`,
      `SELECT COUNT(*) as active FROM alerts ${whereClause} AND resolved_at IS NULL`,
      `SELECT COUNT(*) as acknowledged FROM alerts ${whereClause} AND is_acknowledged = true`,
      `SELECT severity, COUNT(*) as count FROM alerts ${whereClause} GROUP BY severity`,
      `SELECT alert_type, COUNT(*) as count FROM alerts ${whereClause} GROUP BY alert_type`
    ];

    const results = await Promise.all(queries.map(query => executeQuery(query, params)));

    const bySeverity: Record<string, number> = {};
    results[3].rows.forEach(row => {
      bySeverity[row.severity] = parseInt(row.count);
    });

    const byType: Record<string, number> = {};
    results[4].rows.forEach(row => {
      byType[row.alert_type] = parseInt(row.count);
    });

    return {
      total: parseInt(results[0].rows[0].total),
      active: parseInt(results[1].rows[0].active),
      acknowledged: parseInt(results[2].rows[0].acknowledged),
      bySeverity,
      byType
    };
  }

  private static mapAlertRow(row: any): Alert {
    return {
      id: row.id,
      siteId: row.site_id,
      deviceId: row.device_id,
      alertType: row.alert_type,
      severity: row.severity,
      title: row.title,
      message: row.message,
      triggeredValue: row.triggered_value ? parseFloat(row.triggered_value) : undefined,
      thresholdValue: row.threshold_value ? parseFloat(row.threshold_value) : undefined,
      isAcknowledged: row.is_acknowledged,
      acknowledgedBy: row.acknowledged_by,
      acknowledgedAt: row.acknowledged_at,
      resolvedAt: row.resolved_at,
      createdAt: row.created_at
    };
  }
}

export class AlertConfigurationModel {
  /**
   * Create alert configuration
   */
  static async create(configData: AlertConfigurationRequest & { siteId: string }): Promise<AlertConfiguration> {
    const query = `
      INSERT INTO alert_configurations (
        site_id, alert_type, threshold_value, comparison_operator, is_enabled,
        notification_methods, recipients, cooldown_minutes
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, site_id, alert_type, threshold_value, comparison_operator, is_enabled,
                notification_methods, recipients, cooldown_minutes, created_at, updated_at
    `;
    
    const values = [
      configData.siteId,
      configData.alertType,
      configData.thresholdValue,
      configData.comparisonOperator,
      configData.isEnabled ?? true,
      configData.notificationMethods || [],
      configData.recipients || [],
      configData.cooldownMinutes ?? 60
    ];
    
    const result = await executeQuery(query, values);
    return this.mapConfigRow(result.rows[0]);
  }

  /**
   * Get configurations for a site
   */
  static async findBySiteId(siteId: string): Promise<AlertConfiguration[]> {
    const query = `
      SELECT id, site_id, alert_type, threshold_value, comparison_operator, is_enabled,
             notification_methods, recipients, cooldown_minutes, created_at, updated_at
      FROM alert_configurations
      WHERE site_id = $1
      ORDER BY alert_type, created_at
    `;
    
    const result = await executeQuery(query, [siteId]);
    return result.rows.map(row => this.mapConfigRow(row));
  }

  /**
   * Update alert configuration
   */
  static async update(id: string, configData: Partial<AlertConfigurationRequest>): Promise<AlertConfiguration | null> {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (configData.thresholdValue !== undefined) {
      fields.push(`threshold_value = $${paramIndex++}`);
      values.push(configData.thresholdValue);
    }

    if (configData.comparisonOperator !== undefined) {
      fields.push(`comparison_operator = $${paramIndex++}`);
      values.push(configData.comparisonOperator);
    }

    if (configData.isEnabled !== undefined) {
      fields.push(`is_enabled = $${paramIndex++}`);
      values.push(configData.isEnabled);
    }

    if (configData.notificationMethods !== undefined) {
      fields.push(`notification_methods = $${paramIndex++}`);
      values.push(configData.notificationMethods);
    }

    if (configData.recipients !== undefined) {
      fields.push(`recipients = $${paramIndex++}`);
      values.push(configData.recipients);
    }

    if (configData.cooldownMinutes !== undefined) {
      fields.push(`cooldown_minutes = $${paramIndex++}`);
      values.push(configData.cooldownMinutes);
    }

    if (fields.length === 0) {
      return null;
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    const query = `
      UPDATE alert_configurations 
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, site_id, alert_type, threshold_value, comparison_operator, is_enabled,
                notification_methods, recipients, cooldown_minutes, created_at, updated_at
    `;
    
    const result = await executeQuery(query, values);
    return result.rows[0] ? this.mapConfigRow(result.rows[0]) : null;
  }

  private static mapConfigRow(row: any): AlertConfiguration {
    return {
      id: row.id,
      siteId: row.site_id,
      alertType: row.alert_type,
      thresholdValue: row.threshold_value ? parseFloat(row.threshold_value) : undefined,
      comparisonOperator: row.comparison_operator,
      isEnabled: row.is_enabled,
      notificationMethods: row.notification_methods || [],
      recipients: row.recipients || [],
      cooldownMinutes: row.cooldown_minutes,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}