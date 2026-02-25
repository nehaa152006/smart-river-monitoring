-- Migration: Create alerts and alert configurations tables
-- Version: 007
-- Description: Add comprehensive alert management system

-- Create alerts table
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN (
    'water_level_high',
    'water_level_low', 
    'water_level_critical',
    'flow_rate_abnormal',
    'device_offline',
    'device_battery_low',
    'sensor_malfunction',
    'data_quality_poor',
    'connectivity_issues',
    'weather_warning',
    'maintenance_required',
    'flood_warning',
    'drought_warning'
  )),
  severity VARCHAR(10) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  triggered_value DECIMAL(10,3),
  threshold_value DECIMAL(10,3),
  is_acknowledged BOOLEAN DEFAULT FALSE,
  acknowledged_by UUID REFERENCES users(id) ON DELETE SET NULL,
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create alert configurations table
CREATE TABLE IF NOT EXISTS alert_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN (
    'water_level_high',
    'water_level_low', 
    'water_level_critical',
    'flow_rate_abnormal',
    'device_offline',
    'device_battery_low',
    'sensor_malfunction',
    'data_quality_poor',
    'connectivity_issues',
    'weather_warning',
    'maintenance_required',
    'flood_warning',
    'drought_warning'
  )),
  threshold_value DECIMAL(10,3),
  comparison_operator VARCHAR(5) NOT NULL CHECK (comparison_operator IN ('gt', 'lt', 'gte', 'lte', 'eq', 'neq')),
  is_enabled BOOLEAN DEFAULT TRUE,
  notification_methods TEXT[] DEFAULT '{}',
  recipients TEXT[] DEFAULT '{}',
  cooldown_minutes INTEGER DEFAULT 60 CHECK (cooldown_minutes >= 0 AND cooldown_minutes <= 10080),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create notification history table
CREATE TABLE IF NOT EXISTS notification_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  method VARCHAR(20) NOT NULL CHECK (method IN ('email', 'sms', 'push', 'webhook', 'in_app')),
  recipient VARCHAR(500) NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'sent', 'failed', 'retrying')),
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_alerts_site_id ON alerts(site_id);
CREATE INDEX IF NOT EXISTS idx_alerts_device_id ON alerts(device_id);
CREATE INDEX IF NOT EXISTS idx_alerts_alert_type ON alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_alerts_is_acknowledged ON alerts(is_acknowledged);
CREATE INDEX IF NOT EXISTS idx_alerts_resolved_at ON alerts(resolved_at);

CREATE INDEX IF NOT EXISTS idx_alert_configurations_site_id ON alert_configurations(site_id);
CREATE INDEX IF NOT EXISTS idx_alert_configurations_alert_type ON alert_configurations(alert_type);
CREATE INDEX IF NOT EXISTS idx_alert_configurations_is_enabled ON alert_configurations(is_enabled);

CREATE INDEX IF NOT EXISTS idx_notification_history_alert_id ON notification_history(alert_id);
CREATE INDEX IF NOT EXISTS idx_notification_history_method ON notification_history(method);
CREATE INDEX IF NOT EXISTS idx_notification_history_status ON notification_history(status);
CREATE INDEX IF NOT EXISTS idx_notification_history_sent_at ON notification_history(sent_at);

-- Create unique constraint to prevent duplicate alert configurations
CREATE UNIQUE INDEX IF NOT EXISTS idx_alert_configurations_unique ON alert_configurations(site_id, alert_type);

-- Add triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alert_configurations_updated_at BEFORE UPDATE ON alert_configurations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Add trigger to automatically set acknowledged_at when is_acknowledged is set to true
CREATE OR REPLACE FUNCTION set_acknowledged_at()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_acknowledged = TRUE AND OLD.is_acknowledged = FALSE THEN
        NEW.acknowledged_at = CURRENT_TIMESTAMP;
    ELSIF NEW.is_acknowledged = FALSE THEN
        NEW.acknowledged_at = NULL;
        NEW.acknowledged_by = NULL;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER set_acknowledged_at_trigger BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION set_acknowledged_at();

-- Create views for commonly used queries
CREATE OR REPLACE VIEW active_alerts AS
SELECT 
    a.id,
    a.site_id,
    a.device_id,
    a.alert_type,
    a.severity,
    a.title,
    a.message,
    a.triggered_value,
    a.threshold_value,
    a.is_acknowledged,
    a.acknowledged_by,
    a.acknowledged_at,
    a.created_at,
    s.name as site_name,
    d.device_name,
    u.first_name || ' ' || u.last_name as acknowledged_by_name
FROM alerts a
LEFT JOIN sites s ON a.site_id = s.id
LEFT JOIN devices d ON a.device_id = d.id
LEFT JOIN users u ON a.acknowledged_by = u.id
WHERE a.resolved_at IS NULL;

CREATE OR REPLACE VIEW alert_statistics AS
SELECT 
    s.id as site_id,
    s.name as site_name,
    COUNT(a.id) as total_alerts,
    COUNT(CASE WHEN a.resolved_at IS NULL THEN 1 END) as active_alerts,
    COUNT(CASE WHEN a.is_acknowledged = TRUE THEN 1 END) as acknowledged_alerts,
    COUNT(CASE WHEN a.severity = 'critical' THEN 1 END) as critical_alerts,
    COUNT(CASE WHEN a.severity = 'high' THEN 1 END) as high_alerts,
    COUNT(CASE WHEN a.severity = 'medium' THEN 1 END) as medium_alerts,
    COUNT(CASE WHEN a.severity = 'low' THEN 1 END) as low_alerts,
    MAX(a.created_at) as last_alert_at
FROM sites s
LEFT JOIN alerts a ON s.id = a.site_id
GROUP BY s.id, s.name;

-- Grant permissions (adjust based on your user roles)
GRANT SELECT, INSERT, UPDATE, DELETE ON alerts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON alert_configurations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notification_history TO authenticated;
GRANT SELECT ON active_alerts TO authenticated;
GRANT SELECT ON alert_statistics TO authenticated;