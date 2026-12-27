const prisma = require('../config/prisma');
const logger = require('../config/logger');

const createNotification = async ({ type, title, message, userId, taskId = null, projectId = null, dedupKey = null }) => {
  if (!userId) return null;

  try {
    if (dedupKey) {
      return await prisma.notification.upsert({
        where: { dedupKey },
        update: {},
        create: {
          type,
          title,
          message,
          userId,
          taskId,
          projectId,
          dedupKey,
        },
      });
    }

    return await prisma.notification.create({
      data: {
        type,
        title,
        message,
        userId,
        taskId,
        projectId,
      },
    });
  } catch (err) {
    logger.warn({ err: err.message, type, userId }, 'notification_create_failed');
    return null;
  }
};

module.exports = { createNotification };
