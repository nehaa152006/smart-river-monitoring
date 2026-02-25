import { executeQuery } from '../../database/postgresql/connection';
import { NotificationHistory, NotificationMethod, NotificationStatus } from '../../types/alert.types';
import { PaginationOptions, PaginatedResponse } from '../../types/api.types';

export class NotificationHistoryModel {
  /**
   * Create notification history record
   */
  static async create(historyData: {
    alertId: string;
    method: NotificationMethod;
    recipient: string;
    status: NotificationStatus;
    errorMessage?: string;
    retryCount?: number;
  }): Promise<NotificationHistory> {
    const query = `
      INSERT INTO notification_history (
        alert_id, method, recipient, status, error_message, retry_count
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, alert_id, method, recipient, status, sent_at, 
                error_message, retry_count, created_at
    `;
    
    const values = [
      historyData.alertId,
      historyData.method,
      historyData.recipient,
      historyData.status,
      historyData.errorMessage || null,
      historyData.retryCount || 0
    ];
    
    const result = await executeQuery(query, values);
    return this.mapHistoryRow(result.rows[0]);
  }

  /**
   * Update notification status
   */
  static async updateStatus(
    id: string, 
    status: NotificationStatus, 
    errorMessage?: string
  ): Promise<NotificationHistory | null> {
    const query = `
      UPDATE notification_history 
      SET status = $1, error_message = $2, sent_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING id, alert_id, method, recipient, status, sent_at, 
                error_message, retry_count, created_at
    `;
    
    const result = await executeQuery(query, [status, errorMessage || null, id]);
    return result.rows[0] ? this.mapHistoryRow(result.rows[0]) : null;
  }

  /**
   * Increment retry count
   */
  static async incrementRetryCount(id: string): Promise<NotificationHistory | null> {
    const query = `
      UPDATE notification_history 
      SET retry_count = retry_count + 1, status = 'retrying'
      WHERE id = $1
      RETURNING id, alert_id, method, recipient, status, sent_at, 
                error_message, retry_count, created_at
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rows[0] ? this.mapHistoryRow(result.rows[0]) : null;
  }

  /**
   * Get notification history for an alert
   */
  static async findByAlertId(alertId: string): Promise<NotificationHistory[]> {
    const query = `
      SELECT id, alert_id, method, recipient, status, sent_at, 
             error_message, retry_count, created_at
      FROM notification_history
      WHERE alert_id = $1
      ORDER BY created_at DESC
    `;
    
    const result = await executeQuery(query, [alertId]);
    return result.rows.map(row => this.mapHistoryRow(row));
  }

  /**
   * Get notification history with filters and pagination
   */
  static async findAll(
    filters: {
      alertId?: string;
      method?: NotificationMethod;
      status?: NotificationStatus;
      startDate?: Date;
      endDate?: Date;
    } = {},
    pagination?: PaginationOptions
  ): Promise<PaginatedResponse<NotificationHistory>> {
    const limit = pagination?.limit || 50;
    const offset = pagination ? (pagination.page - 1) * pagination.limit : 0;
    const orderBy = pagination?.sortBy || 'created_at';
    const orderDirection = pagination?.sortOrder || 'desc';

    // Build WHERE clause
    const whereConditions = [];
    const queryParams: any[] = [];
    let paramIndex = 1;

    if (filters.alertId) {
      whereConditions.push(`alert_id = $${paramIndex++}`);
      queryParams.push(filters.alertId);
    }

    if (filters.method) {
      whereConditions.push(`method = $${paramIndex++}`);
      queryParams.push(filters.method);
    }

    if (filters.status) {
      whereConditions.push(`status = $${paramIndex++}`);
      queryParams.push(filters.status);
    }

    if (filters.startDate) {
      whereConditions.push(`created_at >= $${paramIndex++}`);
      queryParams.push(filters.startDate);
    }

    if (filters.endDate) {
      whereConditions.push(`created_at <= $${paramIndex++}`);
      queryParams.push(filters.endDate);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(*) FROM notification_history ${whereClause}
    `;

    const dataQuery = `
      SELECT id, alert_id, method, recipient, status, sent_at, 
             error_message, retry_count, created_at
      FROM notification_history
      ${whereClause}
      ORDER BY ${orderBy} ${orderDirection}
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
      data: dataResult.rows.map(row => this.mapHistoryRow(row)),
      meta: {
        page: pagination?.page || 1,
        limit,
        total,
        totalPages
      }
    };
  }

  /**
   * Get notification statistics
   */
  static async getStats(alertId?: string): Promise<{
    total: number;
    byMethod: Record<NotificationMethod, number>;
    byStatus: Record<NotificationStatus, number>;
    totalRetries: number;
    averageRetries: number;
  }> {
    const whereClause = alertId ? 'WHERE alert_id = $1' : '';
    const params = alertId ? [alertId] : [];

    const queries = [
      `SELECT COUNT(*) as total FROM notification_history ${whereClause}`,
      `SELECT method, COUNT(*) as count FROM notification_history ${whereClause} GROUP BY method`,
      `SELECT status, COUNT(*) as count FROM notification_history ${whereClause} GROUP BY status`,
      `SELECT SUM(retry_count) as total_retries, AVG(retry_count) as avg_retries FROM notification_history ${whereClause}`
    ];

    const results = await Promise.all(queries.map(query => executeQuery(query, params)));

    const byMethod: Record<string, number> = {};
    results[1].rows.forEach(row => {
      byMethod[row.method] = parseInt(row.count);
    });

    const byStatus: Record<string, number> = {};
    results[2].rows.forEach(row => {
      byStatus[row.status] = parseInt(row.count);
    });

    return {
      total: parseInt(results[0].rows[0].total),
      byMethod: byMethod as Record<NotificationMethod, number>,
      byStatus: byStatus as Record<NotificationStatus, number>,
      totalRetries: parseInt(results[3].rows[0].total_retries) || 0,
      averageRetries: parseFloat(results[3].rows[0].avg_retries) || 0
    };
  }

  /**
   * Get failed notifications that need retry
   */
  static async getFailedNotifications(maxRetries: number = 3): Promise<NotificationHistory[]> {
    const query = `
      SELECT id, alert_id, method, recipient, status, sent_at, 
             error_message, retry_count, created_at
      FROM notification_history
      WHERE status IN ('failed', 'retrying') 
        AND retry_count < $1
        AND created_at > NOW() - INTERVAL '24 hours'
      ORDER BY created_at ASC
      LIMIT 100
    `;
    
    const result = await executeQuery(query, [maxRetries]);
    return result.rows.map(row => this.mapHistoryRow(row));
  }

  /**
   * Clean up old notification history
   */
  static async cleanup(daysToKeep: number = 90): Promise<number> {
    const query = `
      DELETE FROM notification_history 
      WHERE created_at < NOW() - INTERVAL '${daysToKeep} days'
    `;
    
    const result = await executeQuery(query);
    return result.rowCount || 0;
  }

  private static mapHistoryRow(row: any): NotificationHistory {
    return {
      id: row.id,
      alertId: row.alert_id,
      method: row.method,
      recipient: row.recipient,
      status: row.status,
      sentAt: row.sent_at,
      errorMessage: row.error_message,
      retryCount: row.retry_count
    };
  }
}