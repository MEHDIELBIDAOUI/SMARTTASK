const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const skipInTest = () => env.nodeEnv === 'test';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    error: 'Trop de requêtes effectuées. Veuillez réessayer dans quelques minutes.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    error: 'Trop de tentatives de connexion. Veuillez patienter avant de réessayer.',
  },
});

module.exports = { apiLimiter, authLimiter };
