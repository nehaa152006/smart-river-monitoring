# Backend Directory Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts          # Database connection configs
│   │   ├── redis.ts             # Redis/cache config
│   │   ├── env.ts               # Environment variables validation
│   │   └── swagger.ts           # API documentation config
│   ├── controllers/             # Request handlers
│   │   ├── auth.controller.ts
│   │   ├── sites.controller.ts
│   │   ├── devices.controller.ts
│   │   ├── sensor-data.controller.ts
│   │   ├── alerts.controller.ts
│   │   ├── analytics.controller.ts
│   │   └── users.controller.ts
│   ├── middleware/              # Express middleware
│   │   ├── auth.middleware.ts
│   │   ├── validation.middleware.ts
│   │   ├── rate-limit.middleware.ts
│   │   ├── error-handler.middleware.ts
│   │   └── logger.middleware.ts
│   ├── models/                  # Database models
│   │   ├── postgresql/          # Supabase/PostgreSQL models
│   │   │   ├── User.ts
│   │   │   ├── Site.ts
│   │   │   ├── Device.ts
│   │   │   ├── Alert.ts
│   │   │   └── Permission.ts
│   │   └── mongodb/             # MongoDB models
│   │       ├── SensorReading.ts
│   │       ├── Forecast.ts
│   │       ├── HealthScore.ts
│   │       └── WeatherData.ts
│   ├── routes/                  # API routes
│   │   ├── index.ts             # Main router
│   │   ├── auth.routes.ts
│   │   ├── sites.routes.ts
│   │   ├── devices.routes.ts
│   │   ├── sensor-data.routes.ts
│   │   ├── alerts.routes.ts
│   │   ├── analytics.routes.ts
│   │   └── users.routes.ts
│   ├── services/                # Business logic
│   │   ├── auth.service.ts
│   │   ├── sites.service.ts
│   │   ├── devices.service.ts
│   │   ├── sensor-data.service.ts
│   │   ├── forecast.service.ts
│   │   ├── health-score.service.ts
│   │   ├── alert.service.ts
│   │   ├── notification.service.ts
│   │   ├── weather.service.ts
│   │   └── analytics.service.ts
│   ├── jobs/                    # Background jobs
│   │   ├── scheduler.ts         # Job scheduler setup
│   │   ├── forecast.job.ts      # Water level forecasting
│   │   ├── health-score.job.ts  # Device health scoring
│   │   ├── alert.job.ts         # Alert processing
│   │   ├── weather-sync.job.ts  # Weather data sync
│   │   └── cleanup.job.ts       # Data cleanup
│   ├── utils/                   # Utility functions
│   │   ├── logger.ts            # Winston logger setup
│   │   ├── validation.ts        # Joi validation schemas
│   │   ├── constants.ts         # Application constants
│   │   ├── email.ts             # Email utilities
│   │   ├── sms.ts               # SMS utilities
│   │   └── crypto.ts            # Encryption/hashing utilities
│   ├── types/                   # TypeScript type definitions
│   │   ├── auth.types.ts
│   │   ├── sensor.types.ts
│   │   ├── alert.types.ts
│   │   └── api.types.ts
│   ├── database/                # Database setup and migrations
│   │   ├── postgresql/
│   │   │   ├── connection.ts
│   │   │   ├── migrations/
│   │   │   └── seeds/
│   │   └── mongodb/
│   │       └── connection.ts
│   ├── app.ts                   # Express app setup
│   └── server.ts                # Server entry point
├── tests/                       # Test files
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── docs/                        # Additional documentation
├── scripts/                     # Build and deployment scripts
├── .env.example                 # Environment variables template
├── .gitignore
├── package.json
├── tsconfig.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Key Design Principles

1. **Layered Architecture**: Clear separation between controllers, services, and data access layers
2. **Modular Design**: Each feature has its own controller, service, and routes
3. **Type Safety**: Full TypeScript coverage with proper type definitions
4. **Database Separation**: PostgreSQL for metadata, MongoDB for time-series data
5. **Background Processing**: Separate job system for async tasks
6. **Security First**: Authentication, authorization, and input validation at every layer
7. **Scalability**: Designed to handle high-frequency sensor data ingestion
8. **Observability**: Comprehensive logging and monitoring capabilities