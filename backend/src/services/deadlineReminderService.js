const prisma = require('../config/prisma');
const logger = require('../config/logger');
const { createNotification } = require('./notificationService');

const dayKey = (date) => date.toISOString().slice(0, 10);

const runDeadlineChecks = async () => {
  try {
    const now = new Date();
    const soon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const todayStamp = dayKey(now);

    const tasks = await prisma.task.findMany({
      where: {
        status: { not: 'DONE' },
        dueDate: { not: null, lte: soon },
      },
      include: {
        project: { select: { id: true, name: true, managerId: true } },
      },
    });

    let generated = 0;

    for (const task of tasks) {
      const targetUserId = task.assignedToId || task.project.managerId;
      if (!targetUserId) continue;

      const isOverdue = task.dueDate < now;
      const type = isOverdue ? 'TASK_OVERDUE' : 'DEADLINE_REMINDER';
      const dedupKey = `${type}:${task.id}:${targetUserId}:${todayStamp}`;

      const existing = await prisma.notification.findUnique({ where: { dedupKey } });
      if (existing) continue;

      const title = isOverdue ? 'Tâche en retard' : 'Échéance imminente';
      const formattedDate = task.dueDate.toLocaleDateString('fr-FR');
      const message = isOverdue
        ? `La tâche « ${task.title} » (${task.project.name}) est en retard depuis le ${formattedDate}.`
        : `La tâche « ${task.title} » (${task.project.name}) arrive à échéance le ${formattedDate}.`;

      await createNotification({
        type,
        title,
        message,
        userId: targetUserId,
        taskId: task.id,
        projectId: task.project.id,
        dedupKey,
      });

      generated += 1;
    }

    if (generated > 0) {
      logger.info({ generated }, 'deadline_notifications_generated');
    }

    return generated;
  } catch (err) {
    logger.warn({ err: err.message }, 'deadline_check_failed');
    return 0;
  }
};

module.exports = { runDeadlineChecks };
