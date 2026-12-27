const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');

const buildAccessibleProjectsWhere = (user) => {
  if (user.role === 'ADMIN') return {};
  return {
    OR: [
      { managerId: user.id },
      { members: { some: { userId: user.id } } },
    ],
  };
};

const ensureProjectAccess = async (projectId, user, { requireManage = false } = {}) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: { select: { userId: true } },
    },
  });

  if (!project) {
    throw new AppError(404, 'Projet introuvable.');
  }

  const isAdmin = user.role === 'ADMIN';
  const isManager = project.managerId === user.id;
  const isMember = project.members.some((m) => m.userId === user.id);

  if (requireManage) {
    if (!isAdmin && !isManager) {
      throw new AppError(403, 'Seul l’administrateur ou le chef de ce projet peut effectuer cette action.');
    }
    return project;
  }

  if (!isAdmin && !isManager && !isMember) {
    throw new AppError(403, 'Vous n’avez pas accès à ce projet.');
  }

  return project;
};

module.exports = {
  buildAccessibleProjectsWhere,
  ensureProjectAccess,
};
