# River Water Level Monitoring System - Backend

A comprehensive backend API for a smart river water level monitoring system built with Node.js, TypeScript, Express.js, PostgreSQL (Supabase), and MongoDB.

## 🏗️ Architecture Overview

### Technology Stack
- **Framework**: Node.js + Express.js with TypeScript
- **Databases**: 
  - PostgreSQL (Supabase) - User management, site metadata, configurations
  - MongoDB - Time-series sensor data, forecasts, analytics
- **Authentication**: JWT with role-based access control (admin, operator, viewer)
- **Real-time**: WebSocket support for live data streaming
- **Background Jobs**: Node-cron for scheduled tasks
- **Notifications**: Email (Nodemailer), SMS (Twilio), Push notifications
- **Documentation**: Auto-generated Swagger/OpenAPI docs

### Key Features

1. **Authentication & Authorization**
   - JWT-based authentication
   - Role-based access control (admin, operator, viewer)
   - Site-specific permissions
   - Password management and security

2. **Site & Device Management**
   - CRUD operations for monitoring sites
   - Device registration and configuration
   - Calibration settings and maintenance tracking

3. **Sensor Data Ingestion**
   - High-frequency data ingestion endpoints
   - Bulk data upload support
   - Data validation and quality scoring
   - Duplicate detection and filtering

4. **Real-time Monitoring**
   - Live sensor data streaming
   - Real-time alerts and notifications
   - Dashboard data aggregation

5. **Analytics & Forecasting**
   - Water level prediction using ML models
   - Sensor health scoring
   - Predictive maintenance alerts
   - Historical data analysis

6. **Alert Management**
   - Configurable threshold-based alerts
   - Multiple notification channels (email, SMS, push)
   - Alert acknowledgment and resolution tracking

7. **Data Export & Reporting**
   - CSV/JSON data export
   - Aggregated statistics
   - Custom date range queries
   - Visualization data preparation

## 📋 Prerequisites

- Node.js (v18+)
- PostgreSQL database (or Supabase account)
- MongoDB database (local or cloud)
- Redis (optional, for caching)

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd backend
npm install
```

### 2. Environment Configuration

Copy the environment template and configure your settings:

```bash
cp .env.example .env
```

Fill in your database credentials and API keys in the `.env` file:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
HOST=localhost

# JWT Configuration (Generate secure keys)
JWT_SECRET=your-super-secure-jwt-secret-key-here
JWT_REFRESH_SECRET=your-super-secure-jwt-refresh-secret-key-here

# Database - PostgreSQL (Supabase)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Database - MongoDB
MONGODB_URI=mongodb://localhost:27017/river-monitoring
MONGODB_DB_NAME=river_monitoring

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

### 3. Database Setup

#### PostgreSQL/Supabase Setup

1. Create a Supabase project or set up PostgreSQL
2. Run the database migrations:

```bash
npm run migrate
```

3. Seed initial data (optional):

```bash
npm run seed
```

#### MongoDB Setup

1. Install MongoDB locally or use MongoDB Atlas
2. The application will automatically create collections

### 4. Start the Server

For development:
```bash
npm run dev
```

For production:
```bash
npm run build
npm start
```

### 5. Access the API

- **API Base URL**: http://localhost:5000/api
- **Health Check**: http://localhost:5000/health
- **API Documentation**: http://localhost:5000/api-docs (development only)

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # Request handlers
│   ├── middleware/       # Express middleware
│   ├── models/          # Database models
│   │   ├── postgresql/  # PostgreSQL models
│   │   └── mongodb/     # MongoDB models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── jobs/           # Background jobs
│   ├── utils/          # Utility functions
│   ├── types/          # TypeScript definitions
│   ├── database/       # Database connections
│   ├── app.ts          # Express app setup
│   └── server.ts       # Server entry point
├── tests/              # Test files
├── docs/              # Documentation
├── scripts/           # Build/deployment scripts
└── README.md
```

## 🛠️ Development

### Available Scripts

```bash
# Development
npm run dev          # Start dev server with hot reload
npm run build        # Build for production
npm start            # Start production server

# Testing
npm test             # Run tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage

# Database
npm run migrate      # Run database migrations
npm run seed         # Seed database with initial data

# Code Quality
npm run lint         # Lint TypeScript files
npm run lint:fix     # Fix linting issues
```

### API Documentation

The API documentation is automatically generated and available at:
- Development: http://localhost:5000/api-docs
- Uses OpenAPI 3.0 specification
- Interactive Swagger UI interface

### Authentication

All protected endpoints require a Bearer token:

```bash
Authorization: Bearer <your-jwt-token>
```

To get a token:

1. Register a user: `POST /api/auth/register`
2. Login: `POST /api/auth/login`
3. Use the returned `accessToken` in subsequent requests

### Example API Usage

```bash
# Register a new user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "securepassword",
    "firstName": "Admin",
    "role": "admin"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "securepassword"
  }'

# Access protected route
curl -X GET http://localhost:5000/api/sites \
  -H "Authorization: Bearer <your-token>"
```

## 🔧 Configuration

### Environment Variables

The application uses environment variables for configuration. See `.env.example` for all available options:

- **Server**: Port, host, environment
- **Database**: Connection strings, credentials
- **Authentication**: JWT secrets, token expiration
- **External APIs**: Weather API, ML model endpoints
- **Notifications**: Email, SMS, push notification settings
- **Background Jobs**: Scheduling intervals
- **Security**: Rate limiting, CORS settings

### Database Schema

#### PostgreSQL (Metadata)
- `users` - User accounts and authentication
- `sites` - River monitoring locations
- `devices` - Sensor device information
- `alerts` - Alert history and configurations
- `user_site_permissions` - Site-specific access control

#### MongoDB (Time-series)
- `sensor_readings` - High-frequency sensor data
- `forecasts` - Water level predictions
- `health_scores` - Device health analytics
- `weather_data` - Cached weather information

## 🚨 Error Handling

The API uses consistent error response format:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": { /* Additional error details */ }
}
```

Common HTTP status codes:
- `200` - Success
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

## 🔒 Security Features

- **JWT Authentication** with secure token generation
- **Role-based Access Control** (RBAC)
- **Rate Limiting** to prevent abuse
- **Input Validation** and sanitization
- **SQL Injection Protection**
- **CORS Configuration**
- **Helmet.js** security headers
- **Password Hashing** with bcrypt

## 📊 Monitoring & Logging

- **Structured Logging** with Winston
- **Request/Response Logging** with Morgan
- **Health Check** endpoint for monitoring
- **Performance Metrics** collection
- **Error Tracking** and alerting

## 🔄 Background Jobs

The system includes several background jobs:
- **Data Processing** - Process incoming sensor data
- **Forecasting** - Generate water level predictions
- **Health Scoring** - Calculate device health metrics
- **Alert Processing** - Check thresholds and send notifications
- **Data Cleanup** - Archive old data and cleanup expired sessions
- **Weather Sync** - Fetch and cache weather data

## 🚢 Deployment

### Docker Deployment

```bash
# Build Docker image
docker build -t river-monitoring-api .

# Run with environment file
docker run --env-file .env -p 5000:5000 river-monitoring-api
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure production database URLs
- [ ] Set secure JWT secrets
- [ ] Configure email/SMS services
- [ ] Set up monitoring and logging
- [ ] Configure reverse proxy (nginx)
- [ ] Enable SSL/HTTPS
- [ ] Set up backup strategies
- [ ] Configure health checks

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Contact the development team
- Check the API documentation at `/api-docs`

## 🗺️ Roadmap

- [x] Basic authentication and user management
- [x] Site and device management
- [x] Real-time sensor data ingestion
- [ ] ML-based water level forecasting
- [ ] Advanced analytics dashboard
- [ ] Mobile app API integration
- [ ] IoT device management portal
- [ ] Advanced reporting features

---

**Built with ❤️ for smart water management**