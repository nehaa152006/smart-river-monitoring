# River Water Level Monitoring System - Backend Architecture

## System Architecture

### Technology Stack
- **Framework**: Node.js + Express.js with TypeScript
- **Relational DB**: PostgreSQL (via Supabase) - User management, site metadata, configurations
- **Time-series DB**: MongoDB - Sensor readings, forecasts, health scores
- **Authentication**: JWT-based with role-based access control
- **Background Jobs**: node-cron for scheduled tasks
- **External APIs**: Weather API integration
- **Notifications**: Email (Nodemailer), SMS (Twilio), Push notifications

### Database Schema

#### PostgreSQL (Supabase) - Metadata & Configuration
```sql
-- Users table
users (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  password_hash VARCHAR NOT NULL,
  role ENUM('admin', 'operator', 'viewer') DEFAULT 'viewer',
  first_name VARCHAR,
  last_name VARCHAR,
  phone VARCHAR,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Sites table (river monitoring locations)
sites (
  id UUID PRIMARY KEY,
  name VARCHAR NOT NULL,
  description TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  river_name VARCHAR,
  normal_level DECIMAL(6, 2), -- normal water level in meters
  warning_threshold DECIMAL(6, 2),
  danger_threshold DECIMAL(6, 2),
  critical_threshold DECIMAL(6, 2),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Devices table
devices (
  id UUID PRIMARY KEY,
  site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
  device_name VARCHAR NOT NULL,
  device_type VARCHAR DEFAULT 'water_level_sensor',
  serial_number VARCHAR UNIQUE,
  firmware_version VARCHAR,
  installation_date DATE,
  calibration_offset DECIMAL(6, 3) DEFAULT 0,
  tilt_baseline_pitch DECIMAL(5, 2) DEFAULT 0,
  tilt_baseline_roll DECIMAL(5, 2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- User permissions per site
user_site_permissions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
  can_view BOOLEAN DEFAULT true,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, site_id)
);

-- Alert configurations
alert_configurations (
  id UUID PRIMARY KEY,
  site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
  alert_type VARCHAR NOT NULL, -- 'water_level', 'sensor_health', 'maintenance'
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
alerts (
  id UUID PRIMARY KEY,
  site_id UUID REFERENCES sites(id),
  device_id UUID REFERENCES devices(id),
  alert_type VARCHAR NOT NULL,
  severity ENUM('info', 'warning', 'danger', 'critical'),
  title VARCHAR NOT NULL,
  message TEXT,
  triggered_value DECIMAL(8, 3),
  threshold_value DECIMAL(8, 3),
  is_acknowledged BOOLEAN DEFAULT false,
  acknowledged_by UUID REFERENCES users(id),
  acknowledged_at TIMESTAMP,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### MongoDB - Time-series Data
```typescript
// Sensor readings collection
interface SensorReading {
  _id: ObjectId;
  deviceId: string; // UUID from PostgreSQL
  siteId: string; // UUID from PostgreSQL
  timestamp: Date;
  readings: {
    waterLevel: number; // meters
    tilt: {
      pitch: number; // degrees
      roll: number; // degrees
    };
    battery: {
      voltage: number; // volts
      percentage: number; // 0-100
    };
    connectivity: {
      signalStrength: number; // dBm
      networkType: string; // '4G', '3G', 'WiFi'
    };
    temperature?: number; // Celsius (optional)
    humidity?: number; // percentage (optional)
  };
  dataQuality: {
    isValid: boolean;
    qualityScore: number; // 0-1
    flags: string[]; // ['outlier', 'missing_data', 'sensor_error']
  };
  createdAt: Date;
}

// Water level forecasts collection
interface WaterLevelForecast {
  _id: ObjectId;
  siteId: string;
  generatedAt: Date;
  modelVersion: string;
  forecasts: Array<{
    timestamp: Date;
    predictedLevel: number;
    confidence: number; // 0-1
    upperBound: number;
    lowerBound: number;
  }>;
  inputData: {
    historicalHours: number;
    weatherData: any;
    upstreamData?: any;
  };
}

// Sensor health scores collection
interface SensorHealthScore {
  _id: ObjectId;
  deviceId: string;
  siteId: string;
  timestamp: Date;
  overallScore: number; // 0-100
  components: {
    batteryHealth: number;
    tiltStability: number;
    dataQuality: number;
    connectivity: number;
    calibrationDrift: number;
  };
  predictedMaintenanceDate?: Date;
  recommendations: string[];
  createdAt: Date;
}

// Weather data cache collection
interface WeatherData {
  _id: ObjectId;
  location: {
    latitude: number;
    longitude: number;
  };
  timestamp: Date;
  data: {
    temperature: number;
    humidity: number;
    precipitation: number;
    windSpeed: number;
    pressure: number;
    forecast?: Array<{
      timestamp: Date;
      precipitation: number;
      temperature: number;
    }>;
  };
  source: string; // 'openweather', 'weatherapi'
  expiresAt: Date;
}
```

### API Structure

#### Authentication Routes
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

#### Site Management Routes
- `GET /api/sites` - List all sites (with pagination)
- `GET /api/sites/:id` - Get site details
- `POST /api/sites` - Create new site (admin only)
- `PUT /api/sites/:id` - Update site (admin/operator)
- `DELETE /api/sites/:id` - Delete site (admin only)

#### Device Management Routes
- `GET /api/devices` - List devices
- `GET /api/devices/:id` - Get device details
- `POST /api/devices` - Register new device
- `PUT /api/devices/:id` - Update device settings
- `DELETE /api/devices/:id` - Remove device

#### Sensor Data Routes
- `POST /api/sensor-data` - Ingest sensor reading
- `POST /api/sensor-data/bulk` - Bulk sensor data upload
- `GET /api/sensor-data/:siteId` - Get readings for site
- `GET /api/sensor-data/:siteId/latest` - Get latest reading
- `GET /api/sensor-data/:siteId/export` - Export data (CSV/JSON)

#### Forecast & Analytics Routes
- `GET /api/forecasts/:siteId` - Get water level forecasts
- `GET /api/analytics/health/:deviceId` - Get device health score
- `GET /api/analytics/aggregated/:siteId` - Aggregated statistics
- `GET /api/analytics/trends/:siteId` - Trend analysis

#### Alert Management Routes
- `GET /api/alerts` - List alerts with filters
- `GET /api/alerts/:id` - Get alert details
- `POST /api/alerts/:id/acknowledge` - Acknowledge alert
- `POST /api/alerts/:id/resolve` - Resolve alert
- `GET /api/alerts/configurations/:siteId` - Get alert configs
- `PUT /api/alerts/configurations/:siteId` - Update alert configs

#### User & Permission Management Routes
- `GET /api/users` - List users (admin only)
- `GET /api/users/:id` - Get user details
- `PUT /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Delete user (admin only)
- `GET /api/permissions/:userId` - Get user permissions
- `PUT /api/permissions/:userId` - Update user permissions

### Middleware Stack
1. **CORS** - Cross-origin resource sharing
2. **Rate Limiting** - Prevent API abuse
3. **Authentication** - JWT verification
4. **Authorization** - Role-based access control
5. **Validation** - Request data validation
6. **Logging** - Request/response logging
7. **Error Handling** - Centralized error processing

### Background Jobs
1. **Data Processing** - Process incoming sensor data
2. **Forecasting** - Generate water level predictions
3. **Health Scoring** - Calculate device health metrics
4. **Alert Processing** - Check thresholds and trigger alerts
5. **Data Cleanup** - Archive old data, cleanup expired sessions
6. **Weather Sync** - Fetch and cache weather data