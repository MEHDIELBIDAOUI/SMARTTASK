const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { PUBLIC_USER_SELECT, BRIEF_USER_SELECT } = require('../utils/constants');
const { logActivity } = require('../services/activityService');

const listUsers = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'ADMIN';
  const where = {};

  if (!isAdmin) {
    where.isActive = true;
  }

  if (req.query.role && ['ADMIN', 'MANAGER', 'MEMBER'].includes(req.query.role)) {
    where.role = req.query.role;
  }

  if (req.query.search) {
    const search = String(req.query.search).trim();
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    select: isAdmin ? {
      ...PUBLIC_USER_SELECT,
      _count: {
        select: {
          managedProjects: true,
          memberships: true,
          assignedTasks: true,
        },
      },
    } : BRIEF_USER_SELECT,
    orderBy: { name: 'asc' },
  });

  return res.status(200).json({ users });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, jobTitle, avatarColor } = req.body;
  const data = {};
  if (name !== undefined) data.name = name;
  if (jobTitle !== undefined) data.jobTitle = jobTitle;
  if (avatarColor !== undefined) data.avatarColor = avatarColor;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data,
    select: PUBLIC_USER_SELECT,
  });

  await logActivity({
    action: 'PROFILE_UPDATED',
    entityType: 'USER',
    entityId: user.id,
    description: `Mise à jour du profil de ${user.name}.`,
    userId: user.id,
  });

  return res.status(200).json({ user });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const userRecord = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!userRecord) {
    throw new AppError(404, 'Utilisateur introuvable.');
  }

  const isMatch = await bcrypt.compare(currentPassword, userRecord.password);
  if (!isMatch) {
    throw new AppError(400, 'Le mot de passe actuel est incorrect.');
  }

  if (currentPassword === newPassword) {
    throw new AppError(400, 'Le nouveau mot de passe doit être différent de l’ancien.');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: req.user.id },
    data: { password: hashedPassword },
  });

  await logActivity({
    action: 'PASSWORD_CHANGED',
    entityType: 'USER',
    entityId: req.user.id,
    description: `${req.user.name} a modifié son mot de passe.`,
    userId: req.user.id,
  });

  return res.status(200).json({ message: 'Mot de passe mis à jour avec succès.' });
});

module.exports = { listUsers, updateProfile, changePassword };
