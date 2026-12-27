const app = require('./app');
const { env, validateProductionEnv } = require('./config/env');
const logger = require('./config/logger');
const prisma = require('./config/prisma');
const { runDeadlineChecks } = require('./services/deadlineReminderService');

validateProductionEnv();

const server = app.listen(env.port, '0.0.0.0', () => {
  logger.info({ port: env.port, env: env.nodeEnv }, 'smarttask_backend_started');
});

let reminderTimer = null;
if (env.nodeEnv !== 'test' && env.reminderIntervalMinutes > 0) {
  const intervalMs = env.reminderIntervalMinutes * 60 * 1000;
  setTimeout(() => {
    runDeadlineChecks();
  }, 15_000).unref();
  reminderTimer = setInterval(() => {
    runDeadlineChecks();
  }, intervalMs);
  reminderTimer.unref();
}

const shutdown = async (signal) => {
  logger.info({ signal }, 'shutdown_initiated');
  if (reminderTimer) clearInterval(reminderTimer);

  server.close(async () => {
    try {
      await prisma.$disconnect();
      logger.info('graceful_shutdown_complete');
      process.exit(0);
    } catch (err) {
      logger.error({ err: err.message }, 'shutdown_error');
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('forced_shutdown_timeout');
    process.exit(1);
  }, 10_000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
