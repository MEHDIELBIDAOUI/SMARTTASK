const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { PUBLIC_USER_SELECT, BRIEF_USER_SELECT, ROLE_LABELS } = require('../utils/constants');
const { logActivity } = require('../services/activityService');

const getAdminStats = asyncHandler(async (_req, res) => {
  const now = new Date();
  const [totalUsers, activeUsers, roleGroups, totalProjects, totalTasks, doneTasks, overdueTasks, totalComments] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
      prisma.project.count(),
      prisma.task.count(),
      prisma.task.count({ where: { status: 'DONE' } }),
      prisma.task.count({ where: { status: { not: 'DONE' }, dueDate: { lt: now } } }),
      prisma.comment.count(),
    ]);

  const usersByRole = { ADMIN: 0, MANAGER: 0, MEMBER: 0 };
  for (const g of roleGroups) {
    usersByRole[g.role] = g._count._all;
  }

  return res.status(200).json({
    users: {
      total: totalUsers,
      active: activeUsers,
      inactive: totalUsers - activeUsers,
      byRole: usersByRole,
    },
    projects: { total: totalProjects },
    tasks: {
      total: totalTasks,
      done: doneTasks,
      overdue: overdueTasks,
      completionRate: totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100),
    },
    comments: { total: totalComments },
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const { isActive } = req.body;

  if (targetId === req.user.id && !isActive) {
    throw new AppError(400, 'Vous ne pouvez pas désactiver votre propre compte administrateur.');
  }

  const user = await prisma.user.update({
    where: { id: targetId },
    data: { isActive },
    select: PUBLIC_USER_SELECT,
  });

  await logActivity({
    action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    entityType: 'USER',
    entityId: user.id,
    description: `${req.user.name} a ${isActive ? 'activé' : 'désactivé'} le compte de ${user.name}.`,
    userId: req.user.id,
  });

  return res.status(200).json({ user });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const { role } = req.body;

  if (targetId === req.user.id && role !== 'ADMIN') {
    throw new AppError(400, 'Vous ne pouvez pas retirer votre propre rôle administrateur.');
  }

  const user = await prisma.user.update({
    where: { id: targetId },
    data: { role },
    select: PUBLIC_USER_SELECT,
  });

  await logActivity({
    action: 'USER_ROLE_UPDATED',
    entityType: 'USER',
    entityId: user.id,
    description: `${req.user.name} a attribué le rôle ${ROLE_LABELS[role]} à ${user.name}.`,
    userId: req.user.id,
  });

  return res.status(200).json({ user });
});

const listActivities = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '25', 10) || 25));
  const skip = (page - 1) * limit;

  const [activities, total] = await Promise.all([
    prisma.activityLog.findMany({
      include: {
        user: { select: BRIEF_USER_SELECT },
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.activityLog.count(),
  ]);

  return res.status(200).json({
    activities,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

module.exports = {
  getAdminStats,
  updateUserStatus,
  updateUserRole,
  listActivities,
};
