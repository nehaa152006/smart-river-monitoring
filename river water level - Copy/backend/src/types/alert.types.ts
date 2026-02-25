export type AlertType = 
  | 'water_level_high' 
  | 'water_level_low' 
  | 'water_level_critical' 
  | 'flow_rate_abnormal'
  | 'device_offline' 
  | 'device_battery_low' 
  | 'sensor_malfunction' 
  | 'data_quality_poor' 
  | 'connectivity_issues'
  | 'weather_warning' 
  | 'maintenance_required' 
  | 'flood_warning' 
  | 'drought_warning';

export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';
export type NotificationMethod = 'email' | 'sms' | 'push' | 'webhook' | 'in_app';
export type NotificationStatus = 'pending' | 'sent' | 'failed' | 'retrying';
export type ComparisonOperator = 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'neq';

export interface Alert {
  id: string;
  siteId: string;
  deviceId?: string;
  alertType: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  triggeredValue?: number;
  thresholdValue?: number;
  isAcknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
  createdAt: Date;
}

export interface AlertConfiguration {
  id: string;
  siteId: string;
  alertType: AlertType;
  thresholdValue?: number;
  comparisonOperator: ComparisonOperator;
  isEnabled: boolean;
  notificationMethods: NotificationMethod[];
  recipients: string[];
  cooldownMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AlertCreateRequest {
  siteId: string;
  deviceId?: string;
  alertType: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  triggeredValue?: number;
  thresholdValue?: number;
}

export interface AlertConfigurationRequest {
  alertType: AlertType;
  thresholdValue?: number;
  comparisonOperator: ComparisonOperator;
  isEnabled?: boolean;
  notificationMethods?: NotificationMethod[];
  recipients?: string[];
  cooldownMinutes?: number;
}

export interface AlertQuery {
  siteId?: string;
  alertType?: AlertType;
  severity?: AlertSeverity;
  isAcknowledged?: boolean;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

export interface NotificationPayload {
  alert: Alert;
  site: {
    name: string;
    latitude: number;
    longitude: number;
  };
  device?: {
    deviceName: string;
    serialNumber?: string;
  };
}

export interface EmailNotification {
  to: string[];
  subject: string;
  html: string;
  text?: string;
}

export interface SMSNotification {
  to: string;
  message: string;
}

export interface PushNotification {
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface NotificationHistory {
  id: string;
  alertId: string;
  method: NotificationMethod;
  recipient: string;
  status: NotificationStatus;
  sentAt: Date;
  errorMessage?: string;
  retryCount: number;
}

export interface NotificationRequest {
  method: NotificationMethod;
  recipient: string;
  subject: string;
  message: string;
  alertId?: string;
  priority?: 'low' | 'normal' | 'high';
}

export interface AlertEvaluation {
  siteId: string;
  deviceId?: string;
  alertType: AlertType;
  currentValue: number;
  thresholdValue: number;
  comparisonOperator: ComparisonOperator;
  shouldTrigger: boolean;
  severity: AlertSeverity;
}

// Firebase Cloud Messaging types
export interface FCMNotification {
  title: string;
  body: string;
  data?: Record<string, string>;
  tokens?: string[];
  topic?: string;
  condition?: string;
}

// Webhook notification types
export interface WebhookNotification {
  url: string;
  method: 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  payload: Record<string, any>;
  timeout?: number;
  retries?: number;
}
