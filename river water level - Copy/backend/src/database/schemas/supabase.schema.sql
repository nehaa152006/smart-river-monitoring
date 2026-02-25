/**
 * Supabase/PostgreSQL Schema Definitions
 * 
 * This file contains the complete SQL schema for the River Water Level Monitoring System.
 * Supabase/PostgreSQL is used for structured data, user management, and site configuration.
 */

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";      -- For UUID generation
CREATE EXTENSION IF NOT EXISTS "postgis";        -- For geographic data
CREATE EXTENSION IF NOT EXISTS "pg_cron";        -- For scheduled tasks
CREATE EXTENSION IF NOT EXISTS "timescaledb";    -- For time-series optimization

-- Enum types for better data consistency
CREATE TYPE user_role AS ENUM ('admin', 'operator', 'viewer');
CREATE TYPE site_status AS ENUM ('active', 'inactive', 'maintenance');
CREATE TYPE device_type AS ENUM ('ultrasonic', 'pressure', 'radar', 'camera');
CREATE TYPE alert_severity AS ENUM ('info', 'warning', 'critical');
CREATE TYPE alert_status AS ENUM ('active', 'acknowledged', 'resolved');

-- Users table with enhanced security and preferences
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    encrypted_password TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'viewer',
    first_name TEXT,
    last_name TEXT,
    phone_number TEXT,
    notification_preferences JSONB DEFAULT '{
        "email": true,
        "sms": false,
        "push": false,
        "quiet_hours": {"start": "22:00", "end": "07:00"}
    }'::jsonb,
    last_login_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ,
    account_locked BOOLEAN DEFAULT false,
    failed_attempts INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sites table with geographic and operational data
CREATE TABLE sites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    river_name TEXT NOT NULL,
    location GEOGRAPHY(POINT) NOT NULL,
    elevation FLOAT,
    catchment_area FLOAT,
    upstream_site_id UUID REFERENCES sites(id),
    downstream_site_id UUID REFERENCES sites(id),
    normal_level FLOAT NOT NULL,
    warning_level FLOAT NOT NULL,
    critical_level FLOAT NOT NULL,
    historical_max_level FLOAT,
    historical_min_level FLOAT,
    timezone TEXT NOT NULL DEFAULT 'UTC',
    status site_status DEFAULT 'active',
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT valid_levels CHECK (
        normal_level < warning_level 
        AND warning_level < critical_level
    )
);

-- Devices with enhanced monitoring capabilities
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    device_type device_type NOT NULL,
    hardware_id TEXT UNIQUE,
    firmware_version TEXT,
    status site_status DEFAULT 'active',
    installation_date TIMESTAMPTZ NOT NULL,
    last_maintenance_date TIMESTAMPTZ,
    next_maintenance_due TIMESTAMPTZ,
    calibration_data JSONB,
    configuration JSONB,
    battery_type TEXT,
    expected_battery_life INTERVAL,
    communication_protocol TEXT,
    ip_address INET,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Device maintenance history
CREATE TABLE maintenance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    maintenance_type TEXT NOT NULL,
    performed_by UUID REFERENCES users(id),
    performed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    description TEXT,
    parts_replaced JSONB,
    next_maintenance_date TIMESTAMPTZ,
    readings_before JSONB,
    readings_after JSONB
);

-- Alert configuration and thresholds
CREATE TABLE alert_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    conditions JSONB NOT NULL,
    notification_channels JSONB,
    enabled BOOLEAN DEFAULT true,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Alert history with acknowledgment tracking
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_id UUID REFERENCES alert_configs(id),
    site_id UUID NOT NULL REFERENCES sites(id),
    device_id UUID REFERENCES devices(id),
    severity alert_severity NOT NULL,
    status alert_status DEFAULT 'active',
    message TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT now(),
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by UUID REFERENCES users(id),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES users(id)
);

-- Site access permissions
CREATE TABLE user_site_access (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
    permissions JSONB NOT NULL DEFAULT '{"read": true, "write": false, "admin": false}'::jsonb,
    granted_at TIMESTAMPTZ DEFAULT now(),
    granted_by UUID REFERENCES users(id),
    PRIMARY KEY (user_id, site_id)
);

-- Audit logging for all important changes
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Weather station data
CREATE TABLE weather_stations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_id UUID NOT NULL REFERENCES sites(id),
    name TEXT NOT NULL,
    location GEOGRAPHY(POINT) NOT NULL,
    elevation FLOAT,
    provider TEXT,
    status site_status DEFAULT 'active',
    metadata JSONB
);

-- System health monitoring
CREATE TABLE system_health (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    component_type TEXT NOT NULL,
    component_id UUID,
    status TEXT NOT NULL,
    metrics JSONB,
    last_check_at TIMESTAMPTZ DEFAULT now(),
    next_check_at TIMESTAMPTZ,
    check_interval INTERVAL
);

-- Indexes for common queries and performance
CREATE INDEX idx_sites_location ON sites USING GIST(location);
CREATE INDEX idx_devices_site ON devices(site_id);
CREATE INDEX idx_alerts_site_status ON alerts(site_id, status);
CREATE INDEX idx_alerts_severity ON alerts(severity) WHERE status = 'active';
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_maintenance_device ON maintenance_logs(device_id);

-- Row Level Security (RLS) Policies
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for sites
CREATE POLICY "Users can view assigned sites" ON sites
    FOR SELECT
    USING (
        auth.uid() IN (
            SELECT user_id FROM user_site_access 
            WHERE site_id = sites.id
        )
    );

CREATE POLICY "Admins can manage sites" ON sites
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Functions for common operations
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for timestamp management
CREATE TRIGGER set_timestamp
    BEFORE UPDATE ON sites
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- Function to calculate flood risk
CREATE OR REPLACE FUNCTION calculate_flood_risk(
    current_level FLOAT,
    warning_level FLOAT,
    critical_level FLOAT,
    rainfall_last_24h FLOAT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    risk_level TEXT;
    risk_score FLOAT;
BEGIN
    -- Basic risk calculation
    risk_score := (current_level - warning_level) / (critical_level - warning_level);
    
    -- Determine risk level
    risk_level := CASE
        WHEN risk_score < 0 THEN 'low'
        WHEN risk_score < 0.5 THEN 'moderate'
        WHEN risk_score < 0.8 THEN 'high'
        ELSE 'severe'
    END;
    
    -- Adjust for rainfall if available
    IF rainfall_last_24h IS NOT NULL THEN
        risk_score := risk_score * (1 + (rainfall_last_24h / 100));
    END IF;
    
    RETURN jsonb_build_object(
        'risk_level', risk_level,
        'risk_score', risk_score,
        'calculated_at', now()
    );
END;
$$ LANGUAGE plpgsql;

-- Views for common queries
CREATE OR REPLACE VIEW active_alerts_summary AS
SELECT 
    s.name AS site_name,
    COUNT(*) FILTER (WHERE a.severity = 'critical') AS critical_alerts,
    COUNT(*) FILTER (WHERE a.severity = 'warning') AS warning_alerts,
    COUNT(*) FILTER (WHERE a.severity = 'info') AS info_alerts
FROM sites s
LEFT JOIN alerts a ON s.id = a.site_id
WHERE a.status = 'active'
GROUP BY s.id, s.name;

-- Scheduled cleanup job (requires pg_cron)
SELECT cron.schedule('cleanup-old-alerts', '0 0 * * *', $$
    UPDATE alerts 
    SET status = 'resolved',
        resolved_at = now(),
        resolved_by = NULL
    WHERE status = 'active'
    AND created_at < now() - INTERVAL '30 days'
    AND severity = 'info'
$$);

-- Comments for documentation
COMMENT ON TABLE sites IS 'River monitoring site locations and metadata';
COMMENT ON TABLE devices IS 'IoT devices deployed at monitoring sites';
COMMENT ON TABLE alerts IS 'Historical record of all system alerts';
COMMENT ON COLUMN sites.location IS 'Geographic location (latitude/longitude) of the monitoring site';
COMMENT ON COLUMN devices.calibration_data IS 'Device-specific calibration parameters and history';