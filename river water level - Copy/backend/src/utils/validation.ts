import Joi from 'joi';

// Authentication validation schemas
export const authValidationSchemas = {
  register: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/).required().messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'Password is required'
    }),
    firstName: Joi.string().min(2).max(50).optional().messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name cannot exceed 50 characters'
    }),
    lastName: Joi.string().min(2).max(50).optional().messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name cannot exceed 50 characters'
    }),
    phone: Joi.string().pattern(/^[+]?[1-9][\d\s\-\(\)]{7,15}$/).optional().messages({
      'string.pattern.base': 'Please provide a valid phone number'
    }),
    role: Joi.string().valid('admin', 'operator', 'viewer').optional().default('viewer')
  }),

  login: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().required().messages({
      'any.required': 'Password is required'
    })
  }),

  refreshToken: Joi.object({
    refreshToken: Joi.string().required().messages({
      'any.required': 'Refresh token is required'
    })
  }),

  updateProfile: Joi.object({
    firstName: Joi.string().min(2).max(50).optional().messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name cannot exceed 50 characters'
    }),
    lastName: Joi.string().min(2).max(50).optional().messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name cannot exceed 50 characters'
    }),
    phone: Joi.string().pattern(/^[+]?[1-9][\d\s\-\(\)]{7,15}$/).optional().allow('').messages({
      'string.pattern.base': 'Please provide a valid phone number'
    })
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required().messages({
      'any.required': 'Current password is required'
    }),
    newPassword: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/).required().messages({
      'string.min': 'New password must be at least 8 characters long',
      'string.pattern.base': 'New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'any.required': 'New password is required'
    })
  })
};

// Site validation schemas
export const siteValidationSchemas = {
  create: Joi.object({
    name: Joi.string().min(3).max(255).required().messages({
      'string.min': 'Site name must be at least 3 characters long',
      'string.max': 'Site name cannot exceed 255 characters',
      'any.required': 'Site name is required'
    }),
    description: Joi.string().max(1000).optional().allow('').messages({
      'string.max': 'Description cannot exceed 1000 characters'
    }),
    latitude: Joi.number().min(-90).max(90).required().messages({
      'number.min': 'Latitude must be between -90 and 90 degrees',
      'number.max': 'Latitude must be between -90 and 90 degrees',
      'any.required': 'Latitude is required'
    }),
    longitude: Joi.number().min(-180).max(180).required().messages({
      'number.min': 'Longitude must be between -180 and 180 degrees',
      'number.max': 'Longitude must be between -180 and 180 degrees',
      'any.required': 'Longitude is required'
    }),
    riverName: Joi.string().max(255).optional().allow('').messages({
      'string.max': 'River name cannot exceed 255 characters'
    }),
    normalLevel: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Normal level must be a positive number',
      'number.max': 'Normal level cannot exceed 100 meters'
    }),
    warningThreshold: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Warning threshold must be a positive number',
      'number.max': 'Warning threshold cannot exceed 100 meters'
    }),
    dangerThreshold: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Danger threshold must be a positive number',
      'number.max': 'Danger threshold cannot exceed 100 meters'
    }),
    criticalThreshold: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Critical threshold must be a positive number',
      'number.max': 'Critical threshold cannot exceed 100 meters'
    })
  }).custom((value, helpers) => {
    const { warningThreshold, dangerThreshold, criticalThreshold } = value;
    
    if (warningThreshold && dangerThreshold && warningThreshold >= dangerThreshold) {
      return helpers.error('custom.thresholdOrder', { message: 'Warning threshold must be less than danger threshold' });
    }
    
    if (dangerThreshold && criticalThreshold && dangerThreshold >= criticalThreshold) {
      return helpers.error('custom.thresholdOrder', { message: 'Danger threshold must be less than critical threshold' });
    }
    
    return value;
  }),

  update: Joi.object({
    name: Joi.string().min(3).max(255).optional().messages({
      'string.min': 'Site name must be at least 3 characters long',
      'string.max': 'Site name cannot exceed 255 characters'
    }),
    description: Joi.string().max(1000).optional().allow('').messages({
      'string.max': 'Description cannot exceed 1000 characters'
    }),
    latitude: Joi.number().min(-90).max(90).optional().messages({
      'number.min': 'Latitude must be between -90 and 90 degrees',
      'number.max': 'Latitude must be between -90 and 90 degrees'
    }),
    longitude: Joi.number().min(-180).max(180).optional().messages({
      'number.min': 'Longitude must be between -180 and 180 degrees',
      'number.max': 'Longitude must be between -180 and 180 degrees'
    }),
    riverName: Joi.string().max(255).optional().allow('').messages({
      'string.max': 'River name cannot exceed 255 characters'
    }),
    normalLevel: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Normal level must be a positive number',
      'number.max': 'Normal level cannot exceed 100 meters'
    }),
    warningThreshold: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Warning threshold must be a positive number',
      'number.max': 'Warning threshold cannot exceed 100 meters'
    }),
    dangerThreshold: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Danger threshold must be a positive number',
      'number.max': 'Danger threshold cannot exceed 100 meters'
    }),
    criticalThreshold: Joi.number().min(0).max(100).optional().messages({
      'number.min': 'Critical threshold must be a positive number',
      'number.max': 'Critical threshold cannot exceed 100 meters'
    }),
    isActive: Joi.boolean().optional()
  })
};

// Device validation schemas
export const deviceValidationSchemas = {
  create: Joi.object({
    siteId: Joi.string().guid({ version: 'uuidv4' }).required().messages({
      'string.guid': 'Site ID must be a valid UUID',
      'any.required': 'Site ID is required'
    }),
    deviceName: Joi.string().min(3).max(255).required().messages({
      'string.min': 'Device name must be at least 3 characters long',
      'string.max': 'Device name cannot exceed 255 characters',
      'any.required': 'Device name is required'
    }),
    deviceType: Joi.string().max(100).optional().default('water_level_sensor').messages({
      'string.max': 'Device type cannot exceed 100 characters'
    }),
    serialNumber: Joi.string().max(100).optional().messages({
      'string.max': 'Serial number cannot exceed 100 characters'
    }),
    firmwareVersion: Joi.string().max(50).optional().messages({
      'string.max': 'Firmware version cannot exceed 50 characters'
    }),
    installationDate: Joi.date().max('now').optional().messages({
      'date.max': 'Installation date cannot be in the future'
    }),
    calibrationOffset: Joi.number().min(-10).max(10).optional().default(0).messages({
      'number.min': 'Calibration offset must be between -10 and 10',
      'number.max': 'Calibration offset must be between -10 and 10'
    }),
    tiltBaselinePitch: Joi.number().min(-90).max(90).optional().default(0).messages({
      'number.min': 'Tilt baseline pitch must be between -90 and 90 degrees',
      'number.max': 'Tilt baseline pitch must be between -90 and 90 degrees'
    }),
    tiltBaselineRoll: Joi.number().min(-180).max(180).optional().default(0).messages({
      'number.min': 'Tilt baseline roll must be between -180 and 180 degrees',
      'number.max': 'Tilt baseline roll must be between -180 and 180 degrees'
    })
  }),

  update: Joi.object({
    deviceName: Joi.string().min(3).max(255).optional().messages({
      'string.min': 'Device name must be at least 3 characters long',
      'string.max': 'Device name cannot exceed 255 characters'
    }),
    deviceType: Joi.string().max(100).optional().messages({
      'string.max': 'Device type cannot exceed 100 characters'
    }),
    serialNumber: Joi.string().max(100).optional().messages({
      'string.max': 'Serial number cannot exceed 100 characters'
    }),
    firmwareVersion: Joi.string().max(50).optional().messages({
      'string.max': 'Firmware version cannot exceed 50 characters'
    }),
    installationDate: Joi.date().max('now').optional().messages({
      'date.max': 'Installation date cannot be in the future'
    }),
    calibrationOffset: Joi.number().min(-10).max(10).optional().messages({
      'number.min': 'Calibration offset must be between -10 and 10',
      'number.max': 'Calibration offset must be between -10 and 10'
    }),
    tiltBaselinePitch: Joi.number().min(-90).max(90).optional().messages({
      'number.min': 'Tilt baseline pitch must be between -90 and 90 degrees',
      'number.max': 'Tilt baseline pitch must be between -90 and 90 degrees'
    }),
    tiltBaselineRoll: Joi.number().min(-180).max(180).optional().messages({
      'number.min': 'Tilt baseline roll must be between -180 and 180 degrees',
      'number.max': 'Tilt baseline roll must be between -180 and 180 degrees'
    }),
    isActive: Joi.boolean().optional()
  })
};

// Sensor data validation schemas
export const sensorDataValidationSchemas = {
  single: Joi.object({
    deviceId: Joi.string().guid({ version: 'uuidv4' }).required().messages({
      'string.guid': 'Device ID must be a valid UUID',
      'any.required': 'Device ID is required'
    }),
    timestamp: Joi.date().max('now').required().messages({
      'date.max': 'Timestamp cannot be in the future',
      'any.required': 'Timestamp is required'
    }),
    readings: Joi.object({
      waterLevel: Joi.number().min(0).max(100).required().messages({
        'number.min': 'Water level must be a positive number',
        'number.max': 'Water level cannot exceed 100 meters',
        'any.required': 'Water level is required'
      }),
      tilt: Joi.object({
        pitch: Joi.number().min(-90).max(90).required().messages({
          'number.min': 'Pitch must be between -90 and 90 degrees',
          'number.max': 'Pitch must be between -90 and 90 degrees',
          'any.required': 'Pitch is required'
        }),
        roll: Joi.number().min(-180).max(180).required().messages({
          'number.min': 'Roll must be between -180 and 180 degrees',
          'number.max': 'Roll must be between -180 and 180 degrees',
          'any.required': 'Roll is required'
        })
      }).required(),
      battery: Joi.object({
        voltage: Joi.number().min(0).max(50).required().messages({
          'number.min': 'Battery voltage must be positive',
          'number.max': 'Battery voltage cannot exceed 50V',
          'any.required': 'Battery voltage is required'
        }),
        percentage: Joi.number().min(0).max(100).required().messages({
          'number.min': 'Battery percentage must be between 0 and 100',
          'number.max': 'Battery percentage must be between 0 and 100',
          'any.required': 'Battery percentage is required'
        })
      }).required(),
      connectivity: Joi.object({
        signalStrength: Joi.number().min(-200).max(0).required().messages({
          'number.min': 'Signal strength must be between -200 and 0 dBm',
          'number.max': 'Signal strength must be between -200 and 0 dBm',
          'any.required': 'Signal strength is required'
        }),
        networkType: Joi.string().valid('4G', '3G', '2G', 'WiFi', 'LoRa', 'Ethernet').required().messages({
          'any.only': 'Network type must be one of: 4G, 3G, 2G, WiFi, LoRa, Ethernet',
          'any.required': 'Network type is required'
        })
      }).required(),
      temperature: Joi.number().min(-50).max(100).optional().messages({
        'number.min': 'Temperature must be between -50 and 100 Celsius',
        'number.max': 'Temperature must be between -50 and 100 Celsius'
      }),
      humidity: Joi.number().min(0).max(100).optional().messages({
        'number.min': 'Humidity must be between 0 and 100 percent',
        'number.max': 'Humidity must be between 0 and 100 percent'
      })
    }).required()
  }),

  bulk: Joi.object({
    readings: Joi.array().items(Joi.object({
      deviceId: Joi.string().guid({ version: 'uuidv4' }).required(),
      timestamp: Joi.date().max('now').required(),
      readings: Joi.object({
        waterLevel: Joi.number().min(0).max(100).required(),
        tilt: Joi.object({
          pitch: Joi.number().min(-90).max(90).required(),
          roll: Joi.number().min(-180).max(180).required()
        }).required(),
        battery: Joi.object({
          voltage: Joi.number().min(0).max(50).required(),
          percentage: Joi.number().min(0).max(100).required()
        }).required(),
        connectivity: Joi.object({
          signalStrength: Joi.number().min(-200).max(0).required(),
          networkType: Joi.string().valid('4G', '3G', '2G', 'WiFi', 'LoRa', 'Ethernet').required()
        }).required(),
        temperature: Joi.number().min(-50).max(100).optional(),
        humidity: Joi.number().min(0).max(100).optional()
      }).required()
    })).min(1).max(1000).required().messages({
      'array.min': 'At least one reading is required',
      'array.max': 'Cannot process more than 1000 readings at once',
      'any.required': 'Readings array is required'
    })
  })
};

// Common query validation schemas
export const queryValidationSchemas = {
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1).messages({
      'number.min': 'Page must be a positive integer'
    }),
    limit: Joi.number().integer().min(1).max(100).default(10).messages({
      'number.min': 'Limit must be a positive integer',
      'number.max': 'Limit cannot exceed 100'
    }),
    sortBy: Joi.string().optional().messages({
      'string.base': 'Sort field must be a string'
    }),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc').messages({
      'any.only': 'Sort order must be either "asc" or "desc"'
    })
  }),

  dateRange: Joi.object({
    startDate: Joi.date().optional().messages({
      'date.base': 'Start date must be a valid date'
    }),
    endDate: Joi.date().min(Joi.ref('startDate')).optional().messages({
      'date.base': 'End date must be a valid date',
      'date.min': 'End date must be after start date'
    })
  })
};
