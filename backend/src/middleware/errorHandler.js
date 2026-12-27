const logger = require('../config/logger');
const { env } = require('../config/env');

const notFoundHandler = (req, res) => {
  res.status(404).json({
    error: `Route introuvable : ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, req, res, _next) => {
  if (err?.code === 'P2002') {
    const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'champ unique';
    return res.status(409).json({
      error: `Conflit : une ressource avec ce ${target} existe déjà.`,
    });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({
      error: 'Ressource demandée introuvable.',
    });
  }

  if (err?.code === 'P2003') {
    return res.status(400).json({
      error: 'Référence invalide vers une ressource liée.',
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Format JSON invalide dans le corps de la requête.',
    });
  }

  const statusCode = err.statusCode || 500;
  const isOperational = Boolean(err.isOperational);

  if (statusCode >= 500 || !isOperational) {
    logger.error({
      err: { message: err.message, stack: err.stack, code: err.code },
      method: req.method,
      path: req.originalUrl,
    }, 'unhandled_error');
  }

  const response = {
    error: isOperational ? err.message : 'Erreur interne du serveur.',
  };

  if (err.details) {
    response.details = err.details;
  }

  if (env.nodeEnv === 'development' && !isOperational && err.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};

module.exports = { notFoundHandler, errorHandler };
