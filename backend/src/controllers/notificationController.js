const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const listNotifications = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unreadOnly === 'true';
  const where = {
    userId: req.user.id,
    ...(unreadOnly ? { isRead: false } : {}),
  };

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      include: {
        task: { select: { id: true, title: true, status: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({ where: { userId: req.user.id, isRead: false } }),
  ]);

  return res.status(200).json({ notifications, unreadCount });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await prisma.notification.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });

  if (!notification) {
    throw new AppError(404, 'Notification introuvable.');
  }

  const updated = await prisma.notification.update({
    where: { id: notification.id },
    data: { isRead: true },
  });

  return res.status(200).json({ notification: updated });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.user.id, isRead: false },
    data: { isRead: true },
  });

  return res.status(200).json({ message: 'Toutes les notifications ont été marquées comme lues.' });
});

const deleteNotification = asyncHandler(async (req, res) => {
  const existing = await prisma.notification.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });

  if (!existing) {
    throw new AppError(404, 'Notification introuvable.');
  }

  await prisma.notification.delete({ where: { id: existing.id } });
  return res.status(200).json({ message: 'Notification supprimée.' });
});

module.exports = {
  listNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
