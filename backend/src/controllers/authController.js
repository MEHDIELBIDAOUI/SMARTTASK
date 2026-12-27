const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { env } = require('../config/env');
const { authEventsTotal } = require('../config/metrics');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { PUBLIC_USER_SELECT } = require('../utils/constants');
const { logActivity } = require('../services/activityService');

const AVATAR_PALETTE = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6'];

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const register = asyncHandler(async (req, res) => {
  const { name, email, password, jobTitle } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    authEventsTotal.inc({ event: 'register', status: 'conflict' });
    throw new AppError(409, 'Un compte existe déjà avec cette adresse e-mail.');
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const avatarColor = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: 'MEMBER',
      jobTitle: jobTitle || null,
      avatarColor,
    },
    select: PUBLIC_USER_SELECT,
  });

  const token = signToken(user);
  authEventsTotal.inc({ event: 'register', status: 'success' });

  await logActivity({
    action: 'USER_REGISTERED',
    entityType: 'USER',
    entityId: user.id,
    description: `Inscription de ${user.name} (${user.email}).`,
    userId: user.id,
  });

  return res.status(201).json({ token, user });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const userRecord = await prisma.user.findUnique({ where: { email } });
  if (!userRecord) {
    authEventsTotal.inc({ event: 'login', status: 'invalid_credentials' });
    throw new AppError(401, 'Adresse e-mail ou mot de passe incorrect.');
  }

  const validPassword = await bcrypt.compare(password, userRecord.password);
  if (!validPassword) {
    authEventsTotal.inc({ event: 'login', status: 'invalid_credentials' });
    throw new AppError(401, 'Adresse e-mail ou mot de passe incorrect.');
  }

  if (!userRecord.isActive) {
    authEventsTotal.inc({ event: 'login', status: 'disabled' });
    throw new AppError(403, 'Votre compte est désactivé. Contactez un administrateur.');
  }

  const user = {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    role: userRecord.role,
    isActive: userRecord.isActive,
    jobTitle: userRecord.jobTitle,
    avatarColor: userRecord.avatarColor,
    createdAt: userRecord.createdAt,
    updatedAt: userRecord.updatedAt,
  };

  const token = signToken(user);
  authEventsTotal.inc({ event: 'login', status: 'success' });

  await logActivity({
    action: 'USER_LOGIN',
    entityType: 'USER',
    entityId: user.id,
    description: `Connexion de ${user.name}.`,
    userId: user.id,
  });

  return res.status(200).json({ token, user });
});

const logout = asyncHandler(async (req, res) => {
  await logActivity({
    action: 'USER_LOGOUT',
    entityType: 'USER',
    entityId: req.user.id,
    description: `Déconnexion de ${req.user.name}.`,
    userId: req.user.id,
  });
  return res.status(200).json({ message: 'Déconnexion réussie.' });
});

const me = asyncHandler(async (req, res) => {
  return res.status(200).json({ user: req.user });
});

module.exports = { register, login, logout, me };
