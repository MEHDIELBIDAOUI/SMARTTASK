const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');
const { PUBLIC_USER_SELECT } = require('../utils/constants');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError(401, 'Authentification requise. Veuillez vous connecter.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError(401, 'Jeton d’authentification manquant.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, 'Session invalide ou expirée. Veuillez vous reconnecter.');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    throw new AppError(401, 'Utilisateur introuvable.');
  }

  if (!user.isActive) {
    throw new AppError(403, 'Votre compte a été désactivé. Contactez un administrateur.');
  }

  req.user = user;
  next();
});

module.exports = authenticate;
