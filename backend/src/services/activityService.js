const prisma = require('../config/prisma');
const logger = require('../config/logger');

const logActivity = async ({ action, entityType, entityId = null, description, metadata = null, userId = null, projectId = null }) => {
  try {
    await prisma.activityLog.create({
      data: {
        action,
        entityType,
        entityId,
        description,
        metadata: metadata || undefined,
        userId,
        projectId,
      },
    });
  } catch (err) {
    logger.warn({ err: err.message, action, entityType }, 'activity_log_failed');
  }
};

module.exports = { logActivity };
