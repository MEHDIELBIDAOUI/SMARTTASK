const pino = require('pino');
const { env } = require('./env');

const logger = pino({
  level: env.logLevel,
  base: { service: 'smarttask-backend', env: env.nodeEnv },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['req.headers.authorization', 'password', 'currentPassword', 'newPassword', '*.password'],
    censor: '[REDACTED]',
  },
});

module.exports = logger;
