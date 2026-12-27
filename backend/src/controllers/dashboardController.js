const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { BRIEF_USER_SELECT } = require('../utils/constants');
const { buildAccessibleProjectsWhere } = require('../services/projectAccessService');

const getDashboardStats = asyncHandler(async (req, res) => {
  const projectWhere = buildAccessibleProjectsWhere(req.user);
  const taskWhere = req.user.role === 'ADMIN' ? {} : { project: projectWhere };
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [projects, statusGroups, priorityGroups, overdueTasks, upcomingTasks, recentActivities, unreadNotifications] =
    await Promise.all([
      prisma.project.findMany({
        where: projectWhere,
        select: {
          id: true,
          name: true,
          status: true,
          endDate: true,
          tasks: { select: { status: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.task.groupBy({
        by: ['status'],
        where: taskWhere,
        _count: { _all: true },
      }),
      prisma.task.groupBy({
        by: ['priority'],
        where: taskWhere,
        _count: { _all: true },
      }),
      prisma.task.count({
        where: {
          ...taskWhere,
          status: { not: 'DONE' },
          dueDate: { lt: now },
        },
      }),
      prisma.task.findMany({
        where: {
          ...taskWhere,
          status: { not: 'DONE' },
          dueDate: { not: null, lte: nextWeek },
        },
        include: {
          project: { select: { id: true, name: true } },
          assignedTo: { select: BRIEF_USER_SELECT },
        },
        orderBy: { dueDate: 'asc' },
        take: 6,
      }),
      prisma.activityLog.findMany({
        where: req.user.role === 'ADMIN'
          ? {}
          : {
              OR: [
                { project: projectWhere },
                { userId: req.user.id },
              ],
            },
        include: {
          user: { select: BRIEF_USER_SELECT },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.notification.count({ where: { userId: req.user.id, isRead: false } }),
    ]);

  const statusMap = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
  for (const row of statusGroups) {
    statusMap[row.status] = row._count._all;
  }

  const priorityMap = { LOW: 0, MEDIUM: 0, HIGH: 0 };
  for (const row of priorityGroups) {
    priorityMap[row.priority] = row._count._all;
  }

  const totalTasks = statusMap.TODO + statusMap.IN_PROGRESS + statusMap.DONE;
  const completionRate = totalTasks === 0 ? 0 : Math.round((statusMap.DONE / totalTasks) * 100);

  const projectProgress = projects.slice(0, 6).map((p) => {
    const total = p.tasks.length;
    const done = p.tasks.filter((t) => t.status === 'DONE').length;
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      endDate: p.endDate,
      totalTasks: total,
      doneTasks: done,
      progress: total === 0 ? 0 : Math.round((done / total) * 100),
    };
  });

  return res.status(200).json({
    summary: {
      totalProjects: projects.length,
      totalTasks,
      todoTasks: statusMap.TODO,
      inProgressTasks: statusMap.IN_PROGRESS,
      doneTasks: statusMap.DONE,
      overdueTasks,
      completionRate,
      unreadNotifications,
    },
    tasksByStatus: [
      { status: 'TODO', label: 'À faire', count: statusMap.TODO },
      { status: 'IN_PROGRESS', label: 'En cours', count: statusMap.IN_PROGRESS },
      { status: 'DONE', label: 'Terminé', count: statusMap.DONE },
    ],
    tasksByPriority: [
      { priority: 'LOW', label: 'Faible', count: priorityMap.LOW },
      { priority: 'MEDIUM', label: 'Moyenne', count: priorityMap.MEDIUM },
      { priority: 'HIGH', label: 'Élevée', count: priorityMap.HIGH },
    ],
    projectProgress,
    upcomingTasks,
    recentActivities,
  });
});

module.exports = { getDashboardStats };
