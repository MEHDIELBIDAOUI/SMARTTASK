const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me-smarttask-secret-key';

const makeUser = (overrides = {}) => ({
  id: 1,
  name: 'Amine El Idrissi',
  email: 'amine@smarttask.ma',
  role: 'ADMIN',
  isActive: true,
  jobTitle: 'Administrateur',
  avatarColor: '#4F46E5',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

const makeToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '1h' });

module.exports = { makeUser, makeToken };
