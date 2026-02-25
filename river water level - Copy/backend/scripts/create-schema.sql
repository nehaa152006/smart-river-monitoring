-- River Water Level Monitoring System - PostgreSQL Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom enum types
CREATE TYPE user_role AS ENUM ('admin', 'operator', 'viewer');
CREATE TYPE alert_severity AS ENUM ('info', 'warning', 'danger', 'critical');

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    role user_role DEFAULT 'viewer',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Sites table (river monitoring locations)
CREATE TABLE sites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    river_name VARCHAR(255),
    normal_level DECIMAL(6, 2), -- normal water level in meters
    warning_threshold DECIMAL(6, 2),
    danger_threshold DECIMAL(6, 2),
    critical_threshold DECIMAL(6, 2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT check_latitude CHECK (latitude >= -90 AND latitude <= 90),
    CONSTRAINT check_longitude CHECK (longitude >= -180 AND longitude <= 180),
    CONSTRAINT check_thresholds CHECK (
        (warning_threshold IS NULL OR danger_threshold IS NULL OR warning_threshold < danger_threshold) AND
        (danger_threshold IS NULL OR critical_threshold IS NULL OR danger_threshold < critical_threshold)
    )
);

-- Devices table
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
    device_name VARCHAR(255) NOT NULL,
    device_type VARCHAR(100) DEFAULT 'water_level_sensor',
    serial_number VARCHAR(100) UNIQUE,
    firmware_version VARCHAR(50),
    installation_date DATE,
    calibration_offset DECIMAL(6, 3) DEFAULT 0,
    tilt_baseline_pitch DECIMAL(5, 2) DEFAULT 0,
    tilt_baseline_roll DECIMAL(5, 2) DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- User permissions per site
CREATE TABLE user_site_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
    can_view BOOLEAN DEFAULT true,
    can_edit BOOLEAN DEFAULT false,
    can_delete BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Ensure unique user-site combination
    UNIQUE(user_id, site_id)
);

-- Alert configurations
CREATE TABLE alert_configurations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL, -- 'water_level', 'sensor_health', 'maintenance'
    threshold_value DECIMAL(8, 3),
    comparison_operator VARCHAR(2), -- '>', '<', '>=', '<='
    is_enabled BOOLEAN DEFAULT true,
    notification_methods TEXT[], -- ['email', 'sms', 'push']
    recipients TEXT[], -- email addresses or phone numbers
    cooldown_minutes INTEGER DEFAULT 60, -- prevent spam alerts
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Alert history
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_id UUID REFERENCES sites(id),
    device_id UUID REFERENCES devices(id),
    alert_type VARCHAR(50) NOT NULL,
    severity alert_severity NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    triggered_value DECIMAL(8, 3),
    threshold_value DECIMAL(8, 3),
    is_acknowledged BOOLEAN DEFAULT false,
    acknowledged_by UUID REFERENCES users(id),
    acknowledged_at TIMESTAMP,
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);

CREATE INDEX idx_sites_location ON sites(latitude, longitude);
CREATE INDEX idx_sites_is_active ON sites(is_active);
CREATE INDEX idx_sites_river_name ON sites(river_name);

CREATE INDEX idx_devices_site_id ON devices(site_id);
CREATE INDEX idx_devices_serial_number ON devices(serial_number);
CREATE INDEX idx_devices_is_active ON devices(is_active);

CREATE INDEX idx_user_site_permissions_user_id ON user_site_permissions(user_id);
CREATE INDEX idx_user_site_permissions_site_id ON user_site_permissions(site_id);

CREATE INDEX idx_alert_configurations_site_id ON alert_configurations(site_id);
CREATE INDEX idx_alert_configurations_alert_type ON alert_configurations(alert_type);

CREATE INDEX idx_alerts_site_id ON alerts(site_id);
CREATE INDEX idx_alerts_device_id ON alerts(device_id);
CREATE INDEX idx_alerts_alert_type ON alerts(alert_type);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_is_acknowledged ON alerts(is_acknowledged);
CREATE INDEX idx_alerts_created_at ON alerts(created_at);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sites_updated_at BEFORE UPDATE ON sites FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_alert_configurations_updated_at BEFORE UPDATE ON alert_configurations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user (password: admin123)
-- Note: In production, this should be changed immediately
INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES 
('admin@rivermonitoring.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj8xHZN3f6qO', 'System', 'Administrator', 'admin');

-- Sample site data
INSERT INTO sites (name, description, latitude, longitude, river_name, normal_level, warning_threshold, danger_threshold, critical_threshold) VALUES
('Ganga at Haridwar', 'Main monitoring station at Haridwar on river Ganga', 29.9457, 78.1642, 'Ganga', 2.5, 4.0, 5.5, 7.0),
('Yamuna at Delhi', 'Monitoring station at Delhi on river Yamuna', 28.6139, 77.2090, 'Yamuna', 1.8, 3.0, 4.5, 6.0),
('Brahmaputra at Guwahati', 'Main station at Guwahati on river Brahmaputra', 26.1445, 91.7362, 'Brahmaputra', 3.2, 5.0, 7.0, 9.0);

-- Sample device data  
INSERT INTO devices (site_id, device_name, device_type, serial_number, firmware_version, installation_date) VALUES
((SELECT id FROM sites WHERE name = 'Ganga at Haridwar'), 'WLS-GNG-001', 'water_level_sensor', 'WLS001GNG', 'v2.1.0', '2024-01-15'),
((SELECT id FROM sites WHERE name = 'Yamuna at Delhi'), 'WLS-YMN-001', 'water_level_sensor', 'WLS001YMN', 'v2.1.0', '2024-01-20'),
((SELECT id FROM sites WHERE name = 'Brahmaputra at Guwahati'), 'WLS-BRM-001', 'water_level_sensor', 'WLS001BRM', 'v2.2.0', '2024-02-01');