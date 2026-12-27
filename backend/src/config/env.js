const dotenv = require('dotenv');

dotenv.config();

const parseOrigins = (value) => {
  if (!value) return ['http://localhost:5173', 'http://localhost:8080', 'http://localhost:3000'];
  return value.split(',').map((origin) => origin.trim()).filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number.parseInt(process.env.PORT || '5000', 10),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-change-me-smarttask-secret-key'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  logLevel: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  reminderIntervalMinutes: Number.parseInt(process.env.REMINDER_INTERVAL_MINUTES || '30', 10),
  metricsEnabled: process.env.METRICS_ENABLED !== 'false',
};

const validateProductionEnv = () => {
  if (env.nodeEnv === 'production' && (!env.jwtSecret || env.jwtSecret.length < 32)) {
    throw new Error('JWT_SECRET doit être défini (minimum 32 caractères) en production.');
  }
  if (env.nodeEnv === 'production' && !env.databaseUrl) {
    throw new Error('DATABASE_URL doit être défini en production.');
  }
};

module.exports = { env, validateProductionEnv };
