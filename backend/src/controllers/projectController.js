const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { BRIEF_USER_SELECT } = require('../utils/constants');
const { logActivity } = require('../services/activityService');
const { buildAccessibleProjectsWhere, ensureProjectAccess } = require('../services/projectAccessService');

const summarizeProject = (project) => {
  const tasks = project.tasks || [];
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === 'DONE').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const todoTasks = tasks.filter((t) => t.status === 'TODO').length;
  const now = new Date();
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'DONE' && t.dueDate && new Date(t.dueDate) < now
  ).length;
  const progress = totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100);

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    status: project.status,
    startDate: project.startDate,
    endDate: project.endDate,
    managerId: project.managerId,
    manager: project.manager,
    members: project.members ? project.members.map((m) => ({ ...m.user, joinedAt: m.joinedAt })) : [],
    stats: {
      totalTasks,
      todoTasks,
      inProgressTasks,
      doneTasks,
      overdueTasks,
      progress,
    },
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
};

const listProjects = asyncHandler(async (req, res) => {
  const where = buildAccessibleProjectsWhere(req.user);

  if (req.query.status && ['PLANNED', 'ACTIVE', 'COMPLETED', 'ARCHIVED'].includes(req.query.status)) {
    where.status = req.query.status;
  }

  if (req.query.search) {
    const search = String(req.query.search).trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const projects = await prisma.project.findMany({
    where,
    include: {
      manager: { select: BRIEF_USER_SELECT },
      members: { include: { user: { select: BRIEF_USER_SELECT } } },
      tasks: { select: { id: true, status: true, dueDate: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return res.status(200).json({ projects: projects.map(summarizeProject) });
});

const getProjectById = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  await ensureProjectAccess(projectId, req.user);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      manager: { select: BRIEF_USER_SELECT },
      members: { include: { user: { select: BRIEF_USER_SELECT } } },
      tasks: {
        include: {
          assignedTo: { select: BRIEF_USER_SELECT },
          createdBy: { select: BRIEF_USER_SELECT },
          _count: { select: { comments: true } },
        },
        orderBy: [{ status: 'asc' }, { position: 'asc' }, { dueDate: 'asc' }],
      },
      activityLogs: {
        include: { user: { select: BRIEF_USER_SELECT } },
        orderBy: { createdAt: 'desc' },
        take: 15,
      },
    },
  });

  return res.status(200).json({
    project: {
      ...summarizeProject(project),
      tasks: project.tasks,
      activityLogs: project.activityLogs,
    },
  });
});

const createProject = asyncHandler(async (req, res) => {
  const { name, description, status, startDate, endDate, managerId, memberIds } = req.body;

  const resolvedManagerId = req.user.role === 'ADMIN' && managerId ? managerId : req.user.id;
  const manager = await prisma.user.findUnique({ where: { id: resolvedManagerId } });
  if (!manager || !manager.isActive) {
    throw new AppError(400, 'Le responsable sélectionné est invalide ou inactif.');
  }

  const uniqueMemberIds = Array.from(new Set([resolvedManagerId, ...(memberIds || [])]));

  const project = await prisma.project.create({
    data: {
      name,
      description: description || null,
      status,
      startDate: startDate || null,
      endDate: endDate || null,
      managerId: resolvedManagerId,
      members: {
        create: uniqueMemberIds.map((userId) => ({ userId })),
      },
    },
    include: {
      manager: { select: BRIEF_USER_SELECT },
      members: { include: { user: { select: BRIEF_USER_SELECT } } },
      tasks: { select: { id: true, status: true, dueDate: true } },
    },
  });

  await logActivity({
    action: 'PROJECT_CREATED',
    entityType: 'PROJECT',
    entityId: project.id,
    description: `${req.user.name} a créé le projet « ${project.name} ».`,
    userId: req.user.id,
    projectId: project.id,
  });

  return res.status(201).json({ project: summarizeProject(project) });
});

const updateProject = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  const existing = await ensureProjectAccess(projectId, req.user, { requireManage: true });

  const { name, description, status, startDate, endDate, managerId } = req.body;
  const data = {};
  if (name !== undefined) data.name = name;
  if (description !== undefined) data.description = description;
  if (status !== undefined) data.status = status;
  if (startDate !== undefined) data.startDate = startDate;
  if (endDate !== undefined) data.endDate = endDate;

  const finalStart = startDate !== undefined ? startDate : existing.startDate;
  const finalEnd = endDate !== undefined ? endDate : existing.endDate;
  if (finalStart && finalEnd && finalEnd < finalStart) {
    throw new AppError(400, 'La date de fin doit être postérieure à la date de début.');
  }

  if (managerId !== undefined && req.user.role === 'ADMIN') {
    const newManager = await prisma.user.findUnique({ where: { id: managerId } });
    if (!newManager || !newManager.isActive) {
      throw new AppError(400, 'Le responsable sélectionné est invalide ou inactif.');
    }
    data.managerId = managerId;
    await prisma.projectMember.upsert({
      where: { userId_projectId: { userId: managerId, projectId } },
      update: {},
      create: { userId: managerId, projectId },
    });
  }

  const project = await prisma.project.update({
    where: { id: projectId },
    data,
    include: {
      manager: { select: BRIEF_USER_SELECT },
      members: { include: { user: { select: BRIEF_USER_SELECT } } },
      tasks: { select: { id: true, status: true, dueDate: true } },
    },
  });

  await logActivity({
    action: 'PROJECT_UPDATED',
    entityType: 'PROJECT',
    entityId: project.id,
    description: `${req.user.name} a mis à jour le projet « ${project.name} ».`,
    userId: req.user.id,
    projectId: project.id,
  });

  return res.status(200).json({ project: summarizeProject(project) });
});

const deleteProject = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  const existing = await ensureProjectAccess(projectId, req.user, { requireManage: true });

  await prisma.project.delete({ where: { id: projectId } });

  await logActivity({
    action: 'PROJECT_DELETED',
    entityType: 'PROJECT',
    entityId: projectId,
    description: `${req.user.name} a supprimé le projet « ${existing.name} ».`,
    userId: req.user.id,
  });

  return res.status(200).json({ message: 'Projet supprimé avec succès.' });
});

const addMember = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  const { userId } = req.body;
  const project = await ensureProjectAccess(projectId, req.user, { requireManage: true });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: BRIEF_USER_SELECT });
  if (!user || !user.isActive) {
    throw new AppError(404, 'Utilisateur introuvable ou inactif.');
  }

  await prisma.projectMember.upsert({
    where: { userId_projectId: { userId, projectId } },
    update: {},
    create: { userId, projectId },
  });

  await logActivity({
    action: 'PROJECT_MEMBER_ADDED',
    entityType: 'PROJECT',
    entityId: projectId,
    description: `${req.user.name} a ajouté ${user.name} au projet « ${project.name} ».`,
    userId: req.user.id,
    projectId,
  });

  return res.status(201).json({ member: user, message: 'Membre ajouté au projet.' });
});

const removeMember = asyncHandler(async (req, res) => {
  const { id: projectId, userId } = req.params;
  const project = await ensureProjectAccess(projectId, req.user, { requireManage: true });

  if (project.managerId === userId) {
    throw new AppError(400, 'Impossible de retirer le chef de projet du projet.');
  }

  await prisma.projectMember.deleteMany({
    where: { projectId, userId },
  });

  await logActivity({
    action: 'PROJECT_MEMBER_REMOVED',
    entityType: 'PROJECT',
    entityId: projectId,
    description: `${req.user.name} a retiré un membre du projet « ${project.name} ».`,
    userId: req.user.id,
    projectId,
  });

  return res.status(200).json({ message: 'Membre retiré du projet.' });
});

module.exports = {
  listProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
};
