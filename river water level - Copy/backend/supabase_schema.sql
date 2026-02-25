-- Supabase Database Schema for River Water Level Monitoring System
-- This file contains all tables, indexes, RLS policies, and functions

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- Create enum types
CREATE TYPE user_role AS ENUM ('admin', 'operator', 'viewer', 'system');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE device_status AS ENUM ('active', 'inactive', 'maintenance', 'error');
CREATE TYPE alert_type AS ENUM (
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
);
CREATE TYPE alert_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE notification_method AS ENUM ('email', 'sms', 'push', 'webhook', 'in_app');
CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'failed', 'retrying');
CREATE TYPE comparison_operator AS ENUM ('gt', 'lt', 'gte', 'lte', 'eq', 'neq');

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  role user_role DEFAULT 'viewer',
  status user_status DEFAULT 'active',
  last_login_at TIMESTAMP WITH TIME ZONE,
  profile_image_url TEXT,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Sites table
CREATE TABLE IF NOT EXISTS sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  latitude DECIMAL(10,8) NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude DECIMAL(11,8) NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  location GEOGRAPHY(POINT, 4326) GENERATED ALWAYS AS (ST_Point(longitude, latitude)) STORED,
  river_name VARCHAR(255),
  normal_level DECIMAL(8,3),
  warning_threshold DECIMAL(8,3),
  danger_threshold DECIMAL(8,3),
  critical_threshold DECIMAL(8,3),
  elevation DECIMAL(8,3),
  catchment_area DECIMAL(12,3),
  is_active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Devices table
CREATE TABLE IF NOT EXISTS devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  device_name VARCHAR(255) NOT NULL,
  device_type VARCHAR(100) NOT NULL,
  serial_number VARCHAR(100) UNIQUE,
  manufacturer VARCHAR(100),
  model VARCHAR(100),
  firmware_version VARCHAR(50),
  installation_date DATE,
  last_maintenance_date DATE,
  next_maintenance_date DATE,
  calibration_date DATE,
  status device_status DEFAULT 'active',
  battery_level INTEGER CHECK (battery_level >= 0 AND battery_level <= 100),
  signal_strength INTEGER CHECK (signal_strength >= -120 AND signal_strength <= 0),
  location GEOGRAPHY(POINT, 4326),
  metadata JSONB DEFAULT '{}',
  last_data_received TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Alerts table
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id) ON DELETE SET NULL,
  alert_type alert_type NOT NULL,
  severity alert_severity NOT NULL,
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

-- Alert configurations table
CREATE TABLE IF NOT EXISTS alert_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  alert_type alert_type NOT NULL,
  threshold_value DECIMAL(10,3),
  comparison_operator comparison_operator NOT NULL,
  is_enabled BOOLEAN DEFAULT TRUE,
  notification_methods notification_method[] DEFAULT '{}',
  recipients TEXT[] DEFAULT '{}',
  cooldown_minutes INTEGER DEFAULT 60 CHECK (cooldown_minutes >= 0 AND cooldown_minutes <= 10080),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(site_id, alert_type)
);

-- Notification history table
CREATE TABLE IF NOT EXISTS notification_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  method notification_method NOT NULL,
  recipient VARCHAR(500) NOT NULL,
  status notification_status NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Site permissions table (for granular access control)
CREATE TABLE IF NOT EXISTS site_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  can_view BOOLEAN DEFAULT true,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  can_manage_alerts BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, site_id)
);

-- User sessions table (for token management)
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash VARCHAR(255) NOT NULL,
  device_info JSONB DEFAULT '{}',
  ip_address INET,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- API keys table (for external integrations)
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  key_hash VARCHAR(255) UNIQUE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  permissions JSONB DEFAULT '{}',
  last_used_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- System logs table
CREATE TABLE IF NOT EXISTS system_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level VARCHAR(10) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  user_id UUID REFERENCES users(id),
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

CREATE INDEX IF NOT EXISTS idx_sites_location ON sites USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_sites_active ON sites(is_active);
CREATE INDEX IF NOT EXISTS idx_sites_river_name ON sites(river_name);
CREATE INDEX IF NOT EXISTS idx_sites_created_by ON sites(created_by);

CREATE INDEX IF NOT EXISTS idx_devices_site_id ON devices(site_id);
CREATE INDEX IF NOT EXISTS idx_devices_serial_number ON devices(serial_number);
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_devices_location ON devices USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_devices_last_data ON devices(last_data_received);

CREATE INDEX IF NOT EXISTS idx_alerts_site_id ON alerts(site_id);
CREATE INDEX IF NOT EXISTS idx_alerts_device_id ON alerts(device_id);
CREATE INDEX IF NOT EXISTS idx_alerts_type ON alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_alerts_acknowledged ON alerts(is_acknowledged);
CREATE INDEX IF NOT EXISTS idx_alerts_resolved_at ON alerts(resolved_at);
CREATE INDEX IF NOT EXISTS idx_alerts_composite ON alerts(site_id, alert_type, created_at);

CREATE INDEX IF NOT EXISTS idx_alert_configs_site_id ON alert_configurations(site_id);
CREATE INDEX IF NOT EXISTS idx_alert_configs_type ON alert_configurations(alert_type);
CREATE INDEX IF NOT EXISTS idx_alert_configs_enabled ON alert_configurations(is_enabled);

CREATE INDEX IF NOT EXISTS idx_notification_history_alert_id ON notification_history(alert_id);
CREATE INDEX IF NOT EXISTS idx_notification_history_method ON notification_history(method);
CREATE INDEX IF NOT EXISTS idx_notification_history_status ON notification_history(status);
CREATE INDEX IF NOT EXISTS idx_notification_history_sent_at ON notification_history(sent_at);

CREATE INDEX IF NOT EXISTS idx_site_permissions_user_id ON site_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_site_permissions_site_id ON site_permissions(site_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_active ON api_keys(is_active);

CREATE INDEX IF NOT EXISTS idx_system_logs_level ON system_logs(level);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_system_logs_user_id ON system_logs(user_id);

-- Create functions and triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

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

-- Add triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sites_updated_at BEFORE UPDATE ON sites
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alert_configurations_updated_at BEFORE UPDATE ON alert_configurations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_acknowledged_at_trigger BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION set_acknowledged_at();

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Users policies
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all users" ON users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can manage all users" ON users
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Sites policies
CREATE POLICY "Users can view sites they have permission for" ON sites
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = id 
            AND sp.user_id = auth.uid() 
            AND sp.can_view = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

CREATE POLICY "Users can edit sites they have permission for" ON sites
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = id 
            AND sp.user_id = auth.uid() 
            AND sp.can_edit = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

CREATE POLICY "Admins and operators can create sites" ON sites
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

CREATE POLICY "Users can delete sites they have permission for" ON sites
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = id 
            AND sp.user_id = auth.uid() 
            AND sp.can_delete = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Devices policies
CREATE POLICY "Users can view devices for accessible sites" ON devices
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = devices.site_id 
            AND sp.user_id = auth.uid() 
            AND sp.can_view = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

CREATE POLICY "Users can manage devices for editable sites" ON devices
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = devices.site_id 
            AND sp.user_id = auth.uid() 
            AND sp.can_edit = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

-- Alerts policies
CREATE POLICY "Users can view alerts for accessible sites" ON alerts
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = alerts.site_id 
            AND sp.user_id = auth.uid() 
            AND sp.can_view = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator', 'system')
        )
    );

CREATE POLICY "Users can acknowledge alerts for manageable sites" ON alerts
    FOR UPDATE USING (
        (is_acknowledged = false OR acknowledged_by = auth.uid()) AND (
            EXISTS (
                SELECT 1 FROM site_permissions sp
                WHERE sp.site_id = alerts.site_id 
                AND sp.user_id = auth.uid() 
                AND sp.can_manage_alerts = true
            ) OR
            EXISTS (
                SELECT 1 FROM users 
                WHERE id = auth.uid() AND role IN ('admin', 'operator')
            )
        )
    );

CREATE POLICY "System can create alerts" ON alerts
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator', 'system')
        )
    );

-- Alert configurations policies
CREATE POLICY "Users can view alert configs for accessible sites" ON alert_configurations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = alert_configurations.site_id 
            AND sp.user_id = auth.uid() 
            AND sp.can_view = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

CREATE POLICY "Users can manage alert configs for manageable sites" ON alert_configurations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM site_permissions sp
            WHERE sp.site_id = alert_configurations.site_id 
            AND sp.user_id = auth.uid() 
            AND sp.can_manage_alerts = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

-- Notification history policies
CREATE POLICY "Users can view notification history for accessible alerts" ON notification_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM alerts a
            JOIN site_permissions sp ON sp.site_id = a.site_id
            WHERE a.id = notification_history.alert_id
            AND sp.user_id = auth.uid() 
            AND sp.can_view = true
        ) OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'operator')
        )
    );

CREATE POLICY "System can manage notification history" ON notification_history
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role IN ('admin', 'system')
        )
    );

-- Site permissions policies
CREATE POLICY "Users can view their own permissions" ON site_permissions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all permissions" ON site_permissions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- User sessions policies
CREATE POLICY "Users can view their own sessions" ON user_sessions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can manage their own sessions" ON user_sessions
    FOR ALL USING (user_id = auth.uid());

-- API keys policies
CREATE POLICY "Users can view their own API keys" ON api_keys
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can manage their own API keys" ON api_keys
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Admins can view all API keys" ON api_keys
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- System logs policies
CREATE POLICY "Admins can view all logs" ON system_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view their own activity logs" ON system_logs
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can insert logs" ON system_logs
    FOR INSERT WITH CHECK (true);

-- Create views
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

-- Create functions for common operations
CREATE OR REPLACE FUNCTION get_user_accessible_sites(user_uuid UUID)
RETURNS TABLE(site_id UUID) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT sp.site_id
    FROM site_permissions sp
    WHERE sp.user_id = user_uuid AND sp.can_view = true
    UNION
    SELECT s.id
    FROM sites s
    JOIN users u ON u.id = user_uuid
    WHERE u.role IN ('admin', 'operator');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION check_site_permission(user_uuid UUID, site_uuid UUID, permission_type TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    has_permission BOOLEAN := false;
    user_role_val user_role;
BEGIN
    -- Check if user is admin or operator (full access)
    SELECT role INTO user_role_val FROM users WHERE id = user_uuid;
    
    IF user_role_val IN ('admin', 'operator') THEN
        RETURN true;
    END IF;
    
    -- Check specific permissions
    CASE permission_type
        WHEN 'view' THEN
            SELECT EXISTS(
                SELECT 1 FROM site_permissions 
                WHERE user_id = user_uuid AND site_id = site_uuid AND can_view = true
            ) INTO has_permission;
        WHEN 'edit' THEN
            SELECT EXISTS(
                SELECT 1 FROM site_permissions 
                WHERE user_id = user_uuid AND site_id = site_uuid AND can_edit = true
            ) INTO has_permission;
        WHEN 'delete' THEN
            SELECT EXISTS(
                SELECT 1 FROM site_permissions 
                WHERE user_id = user_uuid AND site_id = site_uuid AND can_delete = true
            ) INTO has_permission;
        WHEN 'manage_alerts' THEN
            SELECT EXISTS(
                SELECT 1 FROM site_permissions 
                WHERE user_id = user_uuid AND site_id = site_uuid AND can_manage_alerts = true
            ) INTO has_permission;
        ELSE
            has_permission := false;
    END CASE;
    
    RETURN has_permission;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert default admin user (update with your actual admin email)
-- Note: This will need to be updated after Supabase auth user is created
-- INSERT INTO users (id, first_name, last_name, email, role, status)
-- VALUES (
--     '00000000-0000-0000-0000-000000000000', -- Replace with actual UUID from auth.users
--     'System',
--     'Administrator', 
--     'admin@rivermonitoring.com',
--     'admin',
--     'active'
-- ) ON CONFLICT (id) DO NOTHING;

-- Create storage buckets (if using Supabase storage)
-- INSERT INTO storage.buckets (id, name, public) 
-- VALUES ('device-images', 'device-images', true);
-- INSERT INTO storage.buckets (id, name, public) 
-- VALUES ('site-images', 'site-images', true);
-- INSERT INTO storage.buckets (id, name, public) 
-- VALUES ('user-avatars', 'user-avatars', true);

-- Create storage policies
-- CREATE POLICY "Public can view device images" ON storage.objects
--     FOR SELECT USING (bucket_id = 'device-images');
-- CREATE POLICY "Authenticated can upload device images" ON storage.objects
--     FOR INSERT WITH CHECK (bucket_id = 'device-images' AND auth.role() = 'authenticated');

-- CREATE POLICY "Public can view site images" ON storage.objects
--     FOR SELECT USING (bucket_id = 'site-images');
-- CREATE POLICY "Authenticated can upload site images" ON storage.objects
--     FOR INSERT WITH CHECK (bucket_id = 'site-images' AND auth.role() = 'authenticated');

-- CREATE POLICY "Users can view their own avatars" ON storage.objects
--     FOR SELECT USING (bucket_id = 'user-avatars');
-- CREATE POLICY "Users can upload their own avatars" ON storage.objects
--     FOR INSERT WITH CHECK (bucket_id = 'user-avatars' AND auth.role() = 'authenticated');

COMMIT;