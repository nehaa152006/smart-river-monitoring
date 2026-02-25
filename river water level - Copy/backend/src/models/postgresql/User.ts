import { executeQuery, executeTransaction } from '../../database/postgresql/connection';
import { User, UserCreateRequest, UserUpdateRequest, UserRole } from '../../types/auth.types';
import { PaginationOptions, PaginatedResponse } from '../../types/api.types';
import bcrypt from 'bcryptjs';
import { config } from '../../config/env';

export class UserModel {
  static async create(userData: UserCreateRequest): Promise<User> {
    const hashedPassword = await bcrypt.hash(userData.password, config.security.bcryptSaltRounds);
    
    const query = `
      INSERT INTO users (email, password_hash, first_name, last_name, phone, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, first_name, last_name, phone, role, is_active, created_at, updated_at
    `;
    
    const values = [
      userData.email.toLowerCase(),
      hashedPassword,
      userData.firstName,
      userData.lastName,
      userData.phone,
      userData.role || 'viewer'
    ];
    
    const result = await executeQuery(query, values);
    return this.mapRow(result.rows[0]);
  }
  
  static async findById(id: string): Promise<User | null> {
    const query = `
      SELECT id, email, first_name, last_name, phone, role, is_active, created_at, updated_at
      FROM users
      WHERE id = $1 AND is_active = true
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }
  
  static async findByEmail(email: string): Promise<User | null> {
    const query = `
      SELECT id, email, first_name, last_name, phone, role, is_active, created_at, updated_at
      FROM users
      WHERE email = $1 AND is_active = true
    `;
    
    const result = await executeQuery(query, [email.toLowerCase()]);
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }
  
  static async findByEmailWithPassword(email: string): Promise<(User & { passwordHash: string }) | null> {
    const query = `
      SELECT id, email, password_hash, first_name, last_name, phone, role, is_active, created_at, updated_at
      FROM users
      WHERE email = $1 AND is_active = true
    `;
    
    const result = await executeQuery(query, [email.toLowerCase()]);
    if (!result.rows[0]) return null;
    
    const row = result.rows[0];
    return {
      ...this.mapRow(row),
      passwordHash: row.password_hash
    };
  }
  
  static async update(id: string, userData: UserUpdateRequest): Promise<User | null> {
    const fields = [];
    const values = [];
    let paramIndex = 1;
    
    if (userData.firstName !== undefined) {
      fields.push(`first_name = $${paramIndex++}`);
      values.push(userData.firstName);
    }
    
    if (userData.lastName !== undefined) {
      fields.push(`last_name = $${paramIndex++}`);
      values.push(userData.lastName);
    }
    
    if (userData.phone !== undefined) {
      fields.push(`phone = $${paramIndex++}`);
      values.push(userData.phone);
    }
    
    if (userData.role !== undefined) {
      fields.push(`role = $${paramIndex++}`);
      values.push(userData.role);
    }
    
    if (userData.isActive !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(userData.isActive);
    }
    
    if (fields.length === 0) {
      return this.findById(id);
    }
    
    fields.push('updated_at = NOW()');
    values.push(id);
    
    const query = `
      UPDATE users 
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, email, first_name, last_name, phone, role, is_active, created_at, updated_at
    `;
    
    const result = await executeQuery(query, values);
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }
  
  static async updatePassword(id: string, newPassword: string): Promise<boolean> {
    const hashedPassword = await bcrypt.hash(newPassword, config.security.bcryptSaltRounds);
    
    const query = `
      UPDATE users 
      SET password_hash = $1, updated_at = NOW()
      WHERE id = $2 AND is_active = true
    `;
    
    const result = await executeQuery(query, [hashedPassword, id]);
    return result.rowCount > 0;
  }
  
  static async delete(id: string): Promise<boolean> {
    const query = `
      UPDATE users 
      SET is_active = false, updated_at = NOW()
      WHERE id = $1
    `;
    
    const result = await executeQuery(query, [id]);
    return result.rowCount > 0;
  }
  
  static async findAll(pagination?: PaginationOptions): Promise<PaginatedResponse<User>> {
    const limit = pagination?.limit || 10;
    const offset = pagination ? (pagination.page - 1) * pagination.limit : 0;
    const orderBy = pagination?.sortBy || 'created_at';
    const orderDirection = pagination?.sortOrder || 'desc';
    
    const countQuery = 'SELECT COUNT(*) FROM users WHERE is_active = true';
    const dataQuery = `
      SELECT id, email, first_name, last_name, phone, role, is_active, created_at, updated_at
      FROM users
      WHERE is_active = true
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
  
  static async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
  
  static async existsByEmail(email: string): Promise<boolean> {
    const query = 'SELECT id FROM users WHERE email = $1';
    const result = await executeQuery(query, [email.toLowerCase()]);
    return result.rows.length > 0;
  }
  
  private static mapRow(row: any): User {
    return {
      id: row.id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      phone: row.phone,
      role: row.role as UserRole,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}