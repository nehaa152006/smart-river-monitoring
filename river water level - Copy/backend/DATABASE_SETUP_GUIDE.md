# Database Setup Guide - River Water Level Monitoring System

This guide provides step-by-step instructions for setting up both Supabase (PostgreSQL) and Firebase (Firestore) databases for the River Water Level Monitoring System.

## Architecture Overview

The system uses a **hybrid database architecture**:

- **Supabase (PostgreSQL)**: Primary relational database for structured data
  - User management and authentication
  - Sites, devices, and alert configurations
  - Alert records and notification history
  - System logs and audit trails

- **Firebase (Firestore)**: NoSQL database for real-time features
  - Real-time sensor data synchronization
  - Live dashboard updates
  - Push notifications and in-app messaging
  - Offline capabilities for mobile apps

- **MongoDB**: Time-series data for historical sensor readings
  - Sensor measurement data
  - Data quality metrics
  - Historical analytics

## 📋 Prerequisites

### For Supabase:
- Supabase account and project
- Database access credentials
- PostGIS extension support

### For Firebase:
- Firebase project with Firestore enabled
- Firebase Admin SDK service account key
- Firebase Authentication configured

### For MongoDB:
- MongoDB Atlas cluster or local MongoDB instance
- Connection string and credentials

## 🗄️ Supabase Setup

### Step 1: Create Supabase Project

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Click "New Project"
3. Fill in project details:
   - Name: `river-monitoring-system`
   - Database Password: Choose a strong password
   - Region: Select closest to your users

### Step 2: Enable Required Extensions

Run these commands in the Supabase SQL editor:

```sql
-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable PostGIS for geographical data
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Enable pg_cron for scheduled jobs (if available)
CREATE EXTENSION IF NOT EXISTS "pg_cron";
```

### Step 3: Execute Schema Migration

1. Copy the content from `supabase_schema.sql`
2. Paste it into the Supabase SQL editor
3. Execute the script

This will create:
- All tables with proper relationships
- Indexes for performance optimization
- Row Level Security (RLS) policies
- Triggers for automatic timestamps
- Views for common queries
- Functions for permission checking

### Step 4: Configure Row Level Security

The schema includes comprehensive RLS policies that:
- Allow users to access only their permitted sites
- Restrict admin functions to admin users
- Ensure data isolation between different user roles

### Step 5: Create Initial Admin User

After setting up Supabase Auth, create your admin user:

```sql
-- First, sign up through Supabase Auth UI or API
-- Then run this to set up the user profile:

INSERT INTO users (id, first_name, last_name, email, role, status)
VALUES (
    'YOUR_AUTH_USER_UUID', -- Get this from auth.users table
    'System',
    'Administrator', 
    'admin@rivermonitoring.com',
    'admin',
    'active'
);
```

### Step 6: Set Up Storage Buckets (Optional)

For file uploads like device images:

```sql
-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) 
VALUES 
    ('device-images', 'device-images', true),
    ('site-images', 'site-images', true),
    ('user-avatars', 'user-avatars', true);

-- Set up storage policies
CREATE POLICY "Public can view images" ON storage.objects
    FOR SELECT USING (bucket_id IN ('device-images', 'site-images'));

CREATE POLICY "Authenticated users can upload" ON storage.objects
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');
```

### Step 7: Get Connection Details

From your Supabase project settings, get:
- Project URL
- Anonymous Key (for client-side access)
- Service Role Key (for server-side access)

Add these to your `.env` file:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 🔥 Firebase Setup

### Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Create a project"
3. Follow the setup wizard
4. Enable Google Analytics (recommended)

### Step 2: Enable Firestore Database

1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in production mode" (we'll use custom rules)
4. Select a location close to your users

### Step 3: Set Up Firestore Security Rules

1. Go to "Firestore Database" → "Rules"
2. Copy the content from `firestore.rules`
3. Replace the default rules and publish

### Step 4: Configure Firestore Indexes

1. Go to "Firestore Database" → "Indexes"
2. Use the Firebase CLI to deploy indexes:

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project
firebase init firestore

# Deploy indexes
firebase deploy --only firestore:indexes
```

Or manually create indexes using the content from `firestore.indexes.json`.

### Step 5: Set Up Firebase Authentication

1. Go to "Authentication" → "Sign-in method"
2. Enable your preferred sign-in methods:
   - Email/Password
   - Google (recommended)
   - Phone (for SMS notifications)

3. Configure authorized domains in Authentication settings

### Step 6: Create Service Account

1. Go to Project Settings → "Service accounts"
2. Click "Generate new private key"
3. Save the JSON file securely
4. Add the file path to your environment variables:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/service-account-key.json
FIREBASE_PROJECT_ID=your-project-id
```

### Step 7: Enable Cloud Messaging (for Push Notifications)

1. Go to Project Settings → "Cloud Messaging"
2. Note your Server Key and Sender ID
3. Configure your mobile app with the configuration files

### Step 8: Set Up Firebase Storage (Optional)

For file uploads and image storage:

1. Go to "Storage" → "Get started"
2. Choose security rules (use production mode)
3. Select a location

Storage rules in `storage.rules`:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /images/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## 🍃 MongoDB Setup

### Step 1: Create MongoDB Atlas Cluster

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster
3. Choose your preferred cloud provider and region
4. Select cluster tier (M0 free tier is fine for development)

### Step 2: Configure Network Access

1. Go to "Network Access"
2. Add your IP address or use 0.0.0.0/0 for development
3. For production, use specific IP addresses

### Step 3: Create Database User

1. Go to "Database Access"
2. Add a new database user
3. Choose password authentication
4. Grant appropriate permissions

### Step 4: Get Connection String

1. Click "Connect" on your cluster
2. Choose "Connect your application"
3. Copy the connection string
4. Replace `<password>` with your database password

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
MONGODB_DB_NAME=river_monitoring
```

### Step 5: Create Indexes for Performance

The MongoDB collections will be created automatically. For optimal performance, create these indexes:

```javascript
// Sensor readings collection
db.sensor_readings.createIndex({ "siteId": 1, "timestamp": -1 })
db.sensor_readings.createIndex({ "deviceId": 1, "timestamp": -1 })
db.sensor_readings.createIndex({ "timestamp": -1 })
db.sensor_readings.createIndex({ "measurements.waterLevel": 1 })
db.sensor_readings.createIndex({ "dataQuality.score": 1 })

// Compound indexes for common queries
db.sensor_readings.createIndex({ 
  "siteId": 1, 
  "deviceId": 1, 
  "timestamp": -1 
})
```

## 🔗 Environment Configuration

Create a `.env` file with all required credentials:

```env
# Server Configuration
NODE_ENV=production
PORT=5000
HOST=0.0.0.0

# JWT Configuration
JWT_SECRET=your-super-secure-jwt-secret-key-here
JWT_REFRESH_SECRET=your-super-secure-jwt-refresh-secret-key-here
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# MongoDB Configuration
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
MONGODB_DB_NAME=river_monitoring

# Firebase Configuration
FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/service-account-key.json
FIREBASE_PROJECT_ID=your-firebase-project-id

# Email Configuration (SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=River Monitoring System <alerts@rivermonitoring.com>

# SMS Configuration (Twilio)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Background Jobs
ENABLE_JOBS=true
ALERT_JOB_INTERVAL=0 */5 * * * *    # Every 5 minutes
FORECAST_JOB_INTERVAL=0 */30 * * * * # Every 30 minutes
HEALTH_SCORE_JOB_INTERVAL=0 0 */6 * * * # Every 6 hours
WEATHER_SYNC_JOB_INTERVAL=0 0 */3 * * * # Every 3 hours
CLEANUP_JOB_INTERVAL=0 0 2 * * *     # Daily at 2 AM

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log

# External APIs
WEATHER_API_KEY=your-weather-api-key
ML_MODEL_URL=http://localhost:8080/predict
ML_MODEL_API_KEY=your-ml-model-api-key
```

## ✅ Verification Steps

### 1. Test Supabase Connection

```bash
# Run this command to test database connectivity
npm run test:db:postgresql
```

### 2. Test Firebase Connection

```bash
# Test Firebase Admin SDK
npm run test:db:firebase
```

### 3. Test MongoDB Connection

```bash
# Test MongoDB connectivity
npm run test:db:mongodb
```

### 4. Run Database Migrations

```bash
# Run all database migrations
npm run migrate

# Or run specific migrations
npm run migrate:postgresql
npm run migrate:mongodb
```

### 5. Seed Initial Data (Optional)

```bash
# Seed development data
npm run seed:dev

# Seed production data (admin user only)
npm run seed:prod
```

## 🔒 Security Best Practices

### Supabase Security:
- ✅ RLS policies are enabled for all tables
- ✅ Service role key is used only on the server
- ✅ Anonymous key is safe for client-side use
- ✅ Database backups are automatically handled

### Firebase Security:
- ✅ Firestore rules enforce user permissions
- ✅ Service account key is kept secure
- ✅ Authentication rules are properly configured
- ✅ Storage rules prevent unauthorized access

### MongoDB Security:
- ✅ IP whitelist is configured
- ✅ Database user has minimal required permissions
- ✅ Connection string is encrypted in transit
- ✅ Regular backups are configured

## 🚀 Production Deployment

### 1. Environment Variables
- Use secure environment variable management
- Rotate secrets regularly
- Use different credentials for each environment

### 2. Monitoring
- Set up database monitoring for all three systems
- Configure alerting for connection failures
- Monitor query performance and optimize as needed

### 3. Backups
- **Supabase**: Automatic backups included in paid plans
- **Firebase**: Automatic backups, export functionality available
- **MongoDB**: Configure automated backups in Atlas

### 4. Scaling
- **Supabase**: Upgrade plan as needed, optimize queries
- **Firebase**: Monitor Firestore usage, implement pagination
- **MongoDB**: Scale cluster vertically or horizontally

## 🔧 Troubleshooting

### Common Supabase Issues:
- **Connection timeout**: Check IP whitelist and credentials
- **RLS policy errors**: Verify user permissions and policy syntax
- **Migration failures**: Check for syntax errors and dependencies

### Common Firebase Issues:
- **Authentication errors**: Verify service account permissions
- **Firestore permission denied**: Check security rules
- **Index missing**: Create required composite indexes

### Common MongoDB Issues:
- **Connection string errors**: Verify username/password encoding
- **Slow queries**: Add appropriate indexes
- **Memory issues**: Optimize aggregation pipelines

## 📚 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Firebase Documentation](https://firebase.google.com/docs)
- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com)
- [PostGIS Documentation](https://postgis.net/docs)
- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)

## 🤝 Support

If you encounter issues during setup:

1. Check the logs in `logs/app.log`
2. Verify all environment variables are set correctly
3. Test each database connection independently
4. Review the security rules and policies
5. Consult the official documentation for each service

---

This setup provides a robust, scalable foundation for the River Water Level Monitoring System with proper security, performance optimization, and real-time capabilities.