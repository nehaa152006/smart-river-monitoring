# Alert and Notification System Implementation

## Overview

The Alert and Notification System has been fully implemented for the River Water Level Monitoring backend. This comprehensive system provides real-time monitoring, alerting, and multi-channel notifications for water level conditions, device health, and system status.

## Features Implemented

### 🔔 Core Alert Management
- **Alert Creation**: Create alerts for various conditions (water levels, device issues, etc.)
- **Alert Types**: 13 different alert types covering all monitoring scenarios
- **Severity Levels**: 4 severity levels (low, medium, high, critical)
- **Alert Lifecycle**: Track alerts from creation to acknowledgment and resolution
- **Alert History**: Complete audit trail of all alert activities

### 📧 Multi-Channel Notifications
- **Email Notifications**: HTML and plain text emails via SMTP (Nodemailer)
- **SMS Notifications**: Text messages via Twilio API
- **Push Notifications**: Mobile push notifications via Firebase Cloud Messaging
- **Webhook Notifications**: HTTP callbacks to external systems
- **In-App Notifications**: System notifications within the application

### ⚙️ Alert Configurations
- **Site-Based Configuration**: Configure alerts per monitoring site
- **Threshold Management**: Set custom thresholds and comparison operators
- **Notification Preferences**: Choose notification methods and recipients per alert type
- **Cooldown Periods**: Prevent notification spam with configurable cooldown timers
- **Enable/Disable**: Toggle alert configurations on/off

### 🔄 Background Processing
- **Automated Alert Checking**: Scheduled jobs to evaluate sensor data against thresholds
- **Device Health Monitoring**: Automatic detection of offline devices and low battery
- **Notification Retry Logic**: Retry failed notifications with exponential backoff
- **Data Cleanup**: Automated cleanup of old alerts and notification history

## Database Schema

### Tables Created
1. **alerts** - Main alert records
2. **alert_configurations** - Alert threshold and notification settings
3. **notification_history** - Track all notification attempts
4. **Views**: active_alerts, alert_statistics

### Key Relationships
- Sites → Alert Configurations (1:many)
- Sites → Alerts (1:many) 
- Devices → Alerts (1:many)
- Users → Alert Acknowledgments (1:many)
- Alerts → Notification History (1:many)

## API Endpoints

### Alert Management
```
POST   /api/alerts                    - Create new alert
GET    /api/alerts                    - List alerts with filtering
GET    /api/alerts/{id}               - Get specific alert
PUT    /api/alerts/{id}/acknowledge   - Acknowledge alert
PUT    /api/alerts/{id}/resolve       - Resolve alert
PUT    /api/alerts/bulk-acknowledge   - Bulk acknowledge multiple alerts
GET    /api/alerts/stats              - Alert statistics
GET    /api/alerts/dashboard          - Alert dashboard summary
```

### Alert Configurations
```
POST   /api/sites/{siteId}/alert-configurations      - Create alert config
GET    /api/sites/{siteId}/alert-configurations      - Get site alert configs
PUT    /api/alert-configurations/{id}                - Update alert config
```

### Alert Operations
```
POST   /api/sites/{siteId}/alerts/evaluate          - Evaluate alert conditions
POST   /api/sites/{siteId}/alerts/check             - Check and trigger alerts
GET    /api/sites/{siteId}/alerts/active            - Get active site alerts
```

## File Structure

```
backend/src/
├── controllers/
│   └── alert.controller.ts         # REST API endpoints
├── services/
│   ├── alert.service.ts             # Business logic
│   └── notification.service.ts     # Multi-channel notifications
├── models/postgresql/
│   ├── Alert.ts                     # Alert data access
│   └── NotificationHistory.ts      # Notification tracking
├── validation/
│   └── alert.validation.ts         # Input validation schemas
├── routes/
│   ├── alert.routes.ts              # Comprehensive route definitions
│   └── alerts.routes.ts             # Main alert routes
├── jobs/
│   └── alert.job.ts                 # Background processing
├── types/
│   └── alert.types.ts               # TypeScript interfaces
└── database/migrations/
    └── 007_create_alerts_tables.sql # Database schema
```

## Alert Types Supported

### Water Level Alerts
- `water_level_high` - Water level above normal
- `water_level_low` - Water level below normal  
- `water_level_critical` - Dangerous water level
- `flood_warning` - Flood risk alert
- `drought_warning` - Drought condition alert

### Device Health Alerts
- `device_offline` - Device not responding
- `device_battery_low` - Low battery warning
- `sensor_malfunction` - Sensor hardware issues
- `connectivity_issues` - Network/connection problems

### Data Quality Alerts
- `data_quality_poor` - Low quality sensor readings
- `flow_rate_abnormal` - Unusual flow patterns

### System Alerts
- `weather_warning` - Weather-related warnings
- `maintenance_required` - Scheduled maintenance alerts

## Configuration

### Environment Variables
```env
# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=River Monitoring <alerts@rivermonitoring.com>

# SMS Configuration (Twilio)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# Firebase Push Notifications
FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/firebase-service-account.json
FIREBASE_PROJECT_ID=your_firebase_project_id

# Background Jobs
ENABLE_JOBS=true
ALERT_JOB_INTERVAL=0 */5 * * * *    # Check alerts every 5 minutes
```

## Background Jobs

### Alert Monitoring Job
- **Frequency**: Every 5 minutes (configurable)
- **Function**: Evaluate sensor data against alert configurations
- **Actions**: Create alerts when thresholds are breached
- **Cooldown**: Respects configuration cooldown periods

### Notification Retry Job
- **Frequency**: Every 10 minutes
- **Function**: Retry failed notifications
- **Max Retries**: 3 attempts per notification
- **Backoff**: Exponential backoff between retries

### Cleanup Job
- **Frequency**: Daily at 3 AM
- **Function**: Remove old resolved alerts and notification history
- **Retention**: 90 days for notifications, 180 days for resolved alerts

### Device Health Job
- **Frequency**: Every 30 minutes
- **Function**: Check device connectivity and battery levels
- **Alerts**: Create alerts for offline devices and low battery

## Notification Features

### Email Notifications
- **HTML Templates**: Professional styled email templates
- **Severity Colors**: Color-coded based on alert severity
- **Rich Content**: Include all alert details, site info, and action links
- **Plain Text Fallback**: Text version for email clients without HTML support

### SMS Notifications
- **Concise Format**: Essential alert information in SMS-friendly format
- **Character Limits**: Optimized for SMS length restrictions
- **Unicode Support**: Handle international characters properly

### Push Notifications
- **FCM Integration**: Firebase Cloud Messaging for mobile notifications
- **Rich Payloads**: Include custom data for app handling
- **Topic Support**: Send to user groups or individual devices
- **Badge Updates**: Update app badge counts

### Webhook Notifications
- **HTTP POST**: Send alert data to external systems
- **Custom Headers**: Configure authentication headers
- **Retry Logic**: Automatic retry on failure
- **Timeout Handling**: Configurable timeout periods

## Security & Performance

### Authentication & Authorization
- **JWT Authentication**: All endpoints require valid JWT tokens
- **Role-Based Access**: Different permissions for admin/operator/viewer roles
- **Site Permissions**: Users can only access alerts for authorized sites

### Rate Limiting
- **API Rate Limits**: Prevent abuse of alert endpoints
- **Bulk Operations**: Special limits for bulk acknowledge operations
- **Alert Creation**: Higher limits for system-generated alerts

### Performance Optimizations
- **Database Indexes**: Optimized indexes for alert queries
- **Pagination**: All list endpoints support pagination
- **Caching**: Alert statistics cached for better performance
- **Background Processing**: Heavy operations moved to background jobs

### Data Validation
- **Input Validation**: Comprehensive Joi schemas for all inputs
- **Type Safety**: Full TypeScript coverage with strict typing
- **SQL Injection Protection**: Parameterized queries throughout
- **XSS Protection**: Input sanitization and output encoding

## Integration Points

### Sensor Data Integration
- **Automatic Evaluation**: Alerts evaluated when new sensor data arrives
- **Threshold Comparison**: Support for all comparison operators (>, <, >=, <=, =, !=)
- **Multi-Parameter**: Can evaluate multiple sensor parameters

### User Management Integration
- **Alert Acknowledgment**: Track which user acknowledged each alert
- **Permission Checking**: Verify user permissions for alert operations
- **Notification Preferences**: Respect user notification settings

### Site Management Integration
- **Site-Based Configuration**: All alert configurations tied to specific sites
- **Site Permissions**: Users only see alerts for authorized sites
- **Site Metadata**: Include site information in alerts and notifications

## Usage Examples

### Creating Alert Configuration
```javascript
POST /api/sites/{siteId}/alert-configurations
{
  "alertType": "water_level_high",
  "thresholdValue": 5.5,
  "comparisonOperator": "gt",
  "isEnabled": true,
  "notificationMethods": ["email", "sms", "push"],
  "recipients": ["admin@example.com", "+1234567890", "fcm_token"],
  "cooldownMinutes": 60
}
```

### Manual Alert Creation
```javascript
POST /api/alerts
{
  "siteId": "123e4567-e89b-12d3-a456-426614174000",
  "deviceId": "123e4567-e89b-12d3-a456-426614174001",
  "alertType": "device_offline",
  "severity": "high",
  "title": "Device Offline",
  "message": "Sensor device has been offline for 30 minutes"
}
```

### Bulk Acknowledge Alerts
```javascript
PUT /api/alerts/bulk-acknowledge
{
  "alertIds": [
    "alert-id-1",
    "alert-id-2", 
    "alert-id-3"
  ]
}
```

## Testing

### Unit Tests
- Service layer tests for business logic
- Model tests for data access
- Validation tests for input schemas

### Integration Tests
- API endpoint tests
- Database integration tests
- Notification service tests

### Load Tests
- Alert processing performance
- Notification throughput
- Database query optimization

## Deployment Considerations

### Database Migration
1. Run migration `007_create_alerts_tables.sql`
2. Verify indexes are created
3. Test views and triggers

### Configuration
1. Set all required environment variables
2. Configure notification service credentials
3. Test notification channels

### Background Jobs
1. Ensure cron jobs are enabled
2. Monitor job execution logs
3. Set up job failure alerts

### Monitoring
1. Monitor alert processing times
2. Track notification success rates
3. Set up system health checks
4. Monitor database performance

## Future Enhancements

### Planned Features
- **Alert Escalation**: Automatic escalation for unacknowledged critical alerts
- **Alert Correlation**: Group related alerts to reduce noise
- **Machine Learning**: Predictive alerting based on historical patterns
- **Mobile App Integration**: Native mobile app notifications
- **Alert Templates**: Customizable alert message templates
- **Notification Scheduling**: Time-based notification preferences

### Performance Improvements
- **Alert Batching**: Process multiple alerts in batches
- **Notification Queuing**: Queue-based notification processing
- **Caching Layer**: Redis caching for frequently accessed data
- **Database Partitioning**: Partition large alert tables by date

This comprehensive alert and notification system provides a solid foundation for monitoring river water levels and ensuring timely response to critical conditions.