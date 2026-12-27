const prisma = require('../config/prisma');
const { taskOperationsTotal } = require('../config/metrics');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { BRIEF_USER_SELECT, STATUS_LABELS } = require('../utils/constants');
const { logActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');
const { ensureProjectAccess } = require('../services/projectAccessService');

const TASK_INCLUDE = {
  project: { select: { id: true, name: true, managerId: true, status: true } },
  assignedTo: { select: BRIEF_USER_SELECT },
  createdBy: { select: BRIEF_USER_SELECT },
  _count: { select: { comments: true } },
};

const listTasks = asyncHandler(async (req, res) => {
  const { projectId, status, priority, assignedToId, search, overdue, sortBy, sortOrder, page, limit } = req.query;

  const where = {};
  if (req.user.role !== 'ADMIN') {
    where.project = {
      OR: [
        { managerId: req.user.id },
        { members: { some: { userId: req.user.id } } },
      ],
    };
  }

  if (projectId) where.projectId = projectId;
  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (assignedToId) where.assignedToId = assignedToId;

  if (overdue === 'true') {
    where.status = status || { not: 'DONE' };
    where.dueDate = { lt: new Date() };
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const orderBy = sortBy === 'dueDate'
    ? [{ dueDate: { sort: sortOrder, nulls: 'last' } }, { createdAt: 'desc' }]
    : [{ [sortBy]: sortOrder }, { createdAt: 'desc' }];

  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: TASK_INCLUDE,
      orderBy,
      skip,
      take: limit,
    }),
    prisma.task.count({ where }),
  ]);

  return res.status(200).json({
    tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.id },
    include: {
      ...TASK_INCLUDE,
      comments: {
        include: { user: { select: BRIEF_USER_SELECT } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!task) {
    throw new AppError(404, 'Tâche introuvable.');
  }

  await ensureProjectAccess(task.projectId, req.user);
  return res.status(200).json({ task });
});

const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, priority, dueDate, projectId, assignedToId, position } = req.body;
  const project = await ensureProjectAccess(projectId, req.user);

  if (assignedToId) {
    const assignee = await prisma.user.findUnique({ where: { id: assignedToId } });
    if (!assignee || !assignee.isActive) {
      throw new AppError(400, 'Le responsable affecté est introuvable ou inactif.');
    }
    await prisma.projectMember.upsert({
      where: { userId_projectId: { userId: assignedToId, projectId } },
      update: {},
      create: { userId: assignedToId, projectId },
    });
  }

  const task = await prisma.task.create({
    data: {
      title,
      description: description || null,
      status,
      priority,
      dueDate: dueDate || null,
      projectId,
      assignedToId: assignedToId || null,
      createdById: req.user.id,
      position,
    },
    include: TASK_INCLUDE,
  });

  taskOperationsTotal.inc({ operation: 'create' });

  await logActivity({
    action: 'TASK_CREATED',
    entityType: 'TASK',
    entityId: task.id,
    description: `${req.user.name} a créé la tâche « ${task.title} ».`,
    userId: req.user.id,
    projectId: task.projectId,
  });

  if (assignedToId && assignedToId !== req.user.id) {
    await createNotification({
      type: 'TASK_ASSIGNED',
      title: 'Nouvelle tâche affectée',
      message: `${req.user.name} vous a affecté la tâche « ${task.title} » dans le projet « ${project.name} ».`,
      userId: assignedToId,
      taskId: task.id,
      projectId: project.id,
    });
  }

  return res.status(201).json({ task });
});

const updateTask = asyncHandler(async (req, res) => {
  const taskId = req.params.id;
  const existing = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: { select: { id: true, name: true, managerId: true } } },
  });

  if (!existing) {
    throw new AppError(404, 'Tâche introuvable.');
  }

  await ensureProjectAccess(existing.projectId, req.user);

  const { title, description, status, priority, dueDate, assignedToId, position } = req.body;
  const data = {};
  if (title !== undefined) data.title = title;
  if (description !== undefined) data.description = description;
  if (status !== undefined) data.status = status;
  if (priority !== undefined) data.priority = priority;
  if (dueDate !== undefined) data.dueDate = dueDate;
  if (position !== undefined) data.position = position;

  if (assignedToId !== undefined) {
    if (assignedToId !== null) {
      const assignee = await prisma.user.findUnique({ where: { id: assignedToId } });
      if (!assignee || !assignee.isActive) {
        throw new AppError(400, 'Le responsable affecté est introuvable ou inactif.');
      }
      await prisma.projectMember.upsert({
        where: { userId_projectId: { userId: assignedToId, projectId: existing.projectId } },
        update: {},
        create: { userId: assignedToId, projectId: existing.projectId },
      });
    }
    data.assignedToId = assignedToId;
  }

  const task = await prisma.task.update({
    where: { id: taskId },
    data,
    include: TASK_INCLUDE,
  });

  taskOperationsTotal.inc({ operation: 'update' });

  const statusChanged = status !== undefined && status !== existing.status;
  const assigneeChanged = assignedToId !== undefined && assignedToId !== existing.assignedToId;

  if (statusChanged) {
    await logActivity({
      action: 'TASK_STATUS_CHANGED',
      entityType: 'TASK',
      entityId: task.id,
      description: `${req.user.name} a déplacé « ${task.title} » vers ${STATUS_LABELS[status]}.`,
      userId: req.user.id,
      projectId: task.projectId,
    });

    const recipients = new Set([task.assignedToId, existing.project.managerId, task.createdById].filter(Boolean));
    recipients.delete(req.user.id);

    await Promise.all(
      Array.from(recipients).map((recipientId) =>
        createNotification({
          type: 'STATUS_CHANGED',
          title: 'Statut de tâche modifié',
          message: `La tâche « ${task.title} » est passée de « ${STATUS_LABELS[existing.status]} » à « ${STATUS_LABELS[status]} ».`,
          userId: recipientId,
          taskId: task.id,
          projectId: task.projectId,
        })
      )
    );
  } else {
    await logActivity({
      action: 'TASK_UPDATED',
      entityType: 'TASK',
      entityId: task.id,
      description: `${req.user.name} a modifié la tâche « ${task.title} ».`,
      userId: req.user.id,
      projectId: task.projectId,
    });
  }

  if (assigneeChanged && assignedToId && assignedToId !== req.user.id) {
    await createNotification({
      type: 'TASK_ASSIGNED',
      title: 'Tâche affectée',
      message: `${req.user.name} vous a affecté la tâche « ${task.title} » (${existing.project.name}).`,
      userId: assignedToId,
      taskId: task.id,
      projectId: task.projectId,
    });
  }

  return res.status(200).json({ task });
});

const updateTaskStatus = asyncHandler(async (req, res, next) => {
  req.body = {
    status: req.body.status,
    ...(req.body.position !== undefined ? { position: req.body.position } : {}),
  };
  return updateTask(req, res, next);
});

const deleteTask = asyncHandler(async (req, res) => {
  const taskId = req.params.id;
  const existing = await prisma.task.findUnique({ where: { id: taskId } });
  if (!existing) {
    throw new AppError(404, 'Tâche introuvable.');
  }

  const project = await ensureProjectAccess(existing.projectId, req.user);
  const canDelete =
    req.user.role === 'ADMIN' ||
    project.managerId === req.user.id ||
    existing.createdById === req.user.id;

  if (!canDelete) {
    throw new AppError(403, 'Vous ne pouvez supprimer que les tâches que vous avez créées ou gérées.');
  }

  await prisma.task.delete({ where: { id: taskId } });
  taskOperationsTotal.inc({ operation: 'delete' });

  await logActivity({
    action: 'TASK_DELETED',
    entityType: 'TASK',
    entityId: taskId,
    description: `${req.user.name} a supprimé la tâche « ${existing.title} ».`,
    userId: req.user.id,
    projectId: existing.projectId,
  });

  return res.status(200).json({ message: 'Tâche supprimée avec succès.' });
});

module.exports = {
  listTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
