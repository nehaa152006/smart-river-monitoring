import Joi from 'joi';

// Alert Type and Severity Enums
const alertTypes = [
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
];

const alertSeverities = ['low', 'medium', 'high', 'critical'];
const notificationMethods = ['email', 'sms', 'push', 'webhook', 'in_app'];
const comparisonOperators = ['gt', 'lt', 'gte', 'lte', 'eq', 'neq'];

// Create Alert Schema
export const createAlertSchema = Joi.object({
  siteId: Joi.string().uuid().required().messages({
    'string.empty': 'Site ID is required',
    'string.uuid': 'Site ID must be a valid UUID',
    'any.required': 'Site ID is required'
  }),
  
  deviceId: Joi.string().uuid().optional().allow(null).messages({
    'string.uuid': 'Device ID must be a valid UUID'
  }),
  
  alertType: Joi.string().valid(...alertTypes).required().messages({
    'string.empty': 'Alert type is required',
    'any.only': `Alert type must be one of: ${alertTypes.join(', ')}`,
    'any.required': 'Alert type is required'
  }),
  
  severity: Joi.string().valid(...alertSeverities).required().messages({
    'string.empty': 'Severity is required',
    'any.only': `Severity must be one of: ${alertSeverities.join(', ')}`,
    'any.required': 'Severity is required'
  }),
  
  title: Joi.string().min(1).max(255).required().messages({
    'string.empty': 'Title is required',
    'string.min': 'Title must be at least 1 character long',
    'string.max': 'Title must not exceed 255 characters',
    'any.required': 'Title is required'
  }),
  
  message: Joi.string().min(1).max(2000).required().messages({
    'string.empty': 'Message is required',
    'string.min': 'Message must be at least 1 character long',
    'string.max': 'Message must not exceed 2000 characters',
    'any.required': 'Message is required'
  }),
  
  triggeredValue: Joi.number().optional().allow(null).messages({
    'number.base': 'Triggered value must be a number'
  }),
  
  thresholdValue: Joi.number().optional().allow(null).messages({
    'number.base': 'Threshold value must be a number'
  })
});

// Create Alert Configuration Schema
export const createAlertConfigurationSchema = Joi.object({
  alertType: Joi.string().valid(...alertTypes).required().messages({
    'string.empty': 'Alert type is required',
    'any.only': `Alert type must be one of: ${alertTypes.join(', ')}`,
    'any.required': 'Alert type is required'
  }),
  
  thresholdValue: Joi.number().optional().allow(null).messages({
    'number.base': 'Threshold value must be a number'
  }),
  
  comparisonOperator: Joi.string().valid(...comparisonOperators).required().messages({
    'string.empty': 'Comparison operator is required',
    'any.only': `Comparison operator must be one of: ${comparisonOperators.join(', ')}`,
    'any.required': 'Comparison operator is required'
  }),
  
  isEnabled: Joi.boolean().default(true).messages({
    'boolean.base': 'Is enabled must be a boolean value'
  }),
  
  notificationMethods: Joi.array()
    .items(Joi.string().valid(...notificationMethods))
    .min(0)
    .default([])
    .messages({
      'array.base': 'Notification methods must be an array',
      'any.only': `Each notification method must be one of: ${notificationMethods.join(', ')}`
    }),
  
  recipients: Joi.array()
    .items(Joi.string().min(1).max(255))
    .min(0)
    .default([])
    .messages({
      'array.base': 'Recipients must be an array',
      'string.empty': 'Recipient cannot be empty',
      'string.max': 'Each recipient must not exceed 255 characters'
    }),
  
  cooldownMinutes: Joi.number()
    .integer()
    .min(0)
    .max(10080) // 1 week max
    .default(60)
    .messages({
      'number.base': 'Cooldown minutes must be a number',
      'number.integer': 'Cooldown minutes must be an integer',
      'number.min': 'Cooldown minutes must be at least 0',
      'number.max': 'Cooldown minutes must not exceed 10080 (1 week)'
    })
});

// Update Alert Configuration Schema
export const updateAlertConfigurationSchema = Joi.object({
  thresholdValue: Joi.number().optional().allow(null).messages({
    'number.base': 'Threshold value must be a number'
  }),
  
  comparisonOperator: Joi.string().valid(...comparisonOperators).optional().messages({
    'any.only': `Comparison operator must be one of: ${comparisonOperators.join(', ')}`
  }),
  
  isEnabled: Joi.boolean().optional().messages({
    'boolean.base': 'Is enabled must be a boolean value'
  }),
  
  notificationMethods: Joi.array()
    .items(Joi.string().valid(...notificationMethods))
    .min(0)
    .optional()
    .messages({
      'array.base': 'Notification methods must be an array',
      'any.only': `Each notification method must be one of: ${notificationMethods.join(', ')}`
    }),
  
  recipients: Joi.array()
    .items(Joi.string().min(1).max(255))
    .min(0)
    .optional()
    .messages({
      'array.base': 'Recipients must be an array',
      'string.empty': 'Recipient cannot be empty',
      'string.max': 'Each recipient must not exceed 255 characters'
    }),
  
  cooldownMinutes: Joi.number()
    .integer()
    .min(0)
    .max(10080)
    .optional()
    .messages({
      'number.base': 'Cooldown minutes must be a number',
      'number.integer': 'Cooldown minutes must be an integer',
      'number.min': 'Cooldown minutes must be at least 0',
      'number.max': 'Cooldown minutes must not exceed 10080 (1 week)'
    })
});

// Alert Query Schema
export const alertQuerySchema = Joi.object({
  siteId: Joi.string().uuid().optional().messages({
    'string.uuid': 'Site ID must be a valid UUID'
  }),
  
  alertType: Joi.string().valid(...alertTypes).optional().messages({
    'any.only': `Alert type must be one of: ${alertTypes.join(', ')}`
  }),
  
  severity: Joi.string().valid(...alertSeverities).optional().messages({
    'any.only': `Severity must be one of: ${alertSeverities.join(', ')}`
  }),
  
  isAcknowledged: Joi.boolean().optional().messages({
    'boolean.base': 'Is acknowledged must be a boolean value'
  }),
  
  startDate: Joi.date().iso().optional().messages({
    'date.base': 'Start date must be a valid date',
    'date.format': 'Start date must be in ISO format'
  }),
  
  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional().messages({
    'date.base': 'End date must be a valid date',
    'date.format': 'End date must be in ISO format',
    'date.min': 'End date must be after start date'
  }),
  
  page: Joi.number().integer().min(1).default(1).messages({
    'number.base': 'Page must be a number',
    'number.integer': 'Page must be an integer',
    'number.min': 'Page must be at least 1'
  }),
  
  limit: Joi.number().integer().min(1).max(100).default(50).messages({
    'number.base': 'Limit must be a number',
    'number.integer': 'Limit must be an integer',
    'number.min': 'Limit must be at least 1',
    'number.max': 'Limit must not exceed 100'
  }),
  
  sortBy: Joi.string()
    .valid('created_at', 'severity', 'alert_type', 'is_acknowledged')
    .default('created_at')
    .messages({
      'any.only': 'Sort by must be one of: created_at, severity, alert_type, is_acknowledged'
    }),
  
  sortOrder: Joi.string().valid('asc', 'desc').default('desc').messages({
    'any.only': 'Sort order must be either asc or desc'
  })
});

// Bulk Acknowledge Schema
export const bulkAcknowledgeSchema = Joi.object({
  alertIds: Joi.array()
    .items(Joi.string().uuid().required())
    .min(1)
    .max(100)
    .required()
    .messages({
      'array.base': 'Alert IDs must be an array',
      'array.min': 'At least one alert ID is required',
      'array.max': 'Cannot acknowledge more than 100 alerts at once',
      'any.required': 'Alert IDs are required',
      'string.uuid': 'Each alert ID must be a valid UUID'
    })
});

// Alert Evaluation Schema
export const alertEvaluationSchema = Joi.object({
  deviceId: Joi.string().uuid().optional().messages({
    'string.uuid': 'Device ID must be a valid UUID'
  })
});

// UUID Parameter Schema
export const uuidParamSchema = Joi.object({
  id: Joi.string().uuid().required().messages({
    'string.uuid': 'ID must be a valid UUID',
    'any.required': 'ID is required'
  }),
  
  siteId: Joi.string().uuid().optional().messages({
    'string.uuid': 'Site ID must be a valid UUID'
  })
});

// Email validation helper
export const emailValidation = Joi.string().email().messages({
  'string.email': 'Must be a valid email address'
});

// Phone number validation helper
export const phoneValidation = Joi.string().pattern(/^\+?[\d\s\-\(\)]+$/).min(10).max(20).messages({
  'string.pattern.base': 'Must be a valid phone number',
  'string.min': 'Phone number must be at least 10 characters',
  'string.max': 'Phone number must not exceed 20 characters'
});

// Webhook URL validation helper
export const webhookUrlValidation = Joi.string().uri({ scheme: ['http', 'https'] }).messages({
  'string.uri': 'Must be a valid HTTP/HTTPS URL'
});

// Notification recipient validation based on method
export const validateNotificationRecipient = (method: string, recipient: string): boolean => {
  switch (method) {
    case 'email':
      const { error: emailError } = emailValidation.validate(recipient);
      return !emailError;
    case 'sms':
      const { error: phoneError } = phoneValidation.validate(recipient);
      return !phoneError;
    case 'webhook':
      const { error: webhookError } = webhookUrlValidation.validate(recipient);
      return !webhookError;
    case 'push':
      // FCM tokens, topics, or conditions - basic validation
      return recipient.length > 0 && recipient.length <= 1000;
    case 'in_app':
      // User ID or group ID
      return recipient.length > 0 && recipient.length <= 255;
    default:
      return false;
  }
};

// Custom validation for alert configuration
export const validateAlertConfiguration = (value: any, helpers: any) => {
  const { alertType, thresholdValue, comparisonOperator } = value;
  
  // Certain alert types require threshold values
  const thresholdRequiredTypes = [
    'water_level_high',
    'water_level_low',
    'water_level_critical',
    'flow_rate_abnormal',
    'device_battery_low',
    'data_quality_poor'
  ];
  
  if (thresholdRequiredTypes.includes(alertType)) {
    if (thresholdValue === null || thresholdValue === undefined) {
      return helpers.error('custom.thresholdRequired', { alertType });
    }
  }
  
  // Validate notification recipients based on methods
  if (value.notificationMethods && value.recipients) {
    for (const method of value.notificationMethods) {
      for (const recipient of value.recipients) {
        if (!validateNotificationRecipient(method, recipient)) {
          return helpers.error('custom.invalidRecipient', { method, recipient });
        }
      }
    }
  }
  
  return value;
};

// Add custom validation messages
export const customValidationMessages = {
  'custom.thresholdRequired': 'Threshold value is required for alert type {{#alertType}}',
  'custom.invalidRecipient': 'Invalid recipient {{#recipient}} for notification method {{#method}}'
};