const AppError = require('../utils/AppError');

const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError(401, 'Authentification requise.'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError(403, 'Accès refusé : permissions insuffisantes.'));
  }
  return next();
};

module.exports = authorize;
