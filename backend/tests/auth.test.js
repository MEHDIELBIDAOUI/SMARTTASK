const request = require('supertest');
const bcrypt = require('bcryptjs');
const mockPrisma = require('./helpers/mockPrisma');
const { makeUser, makeToken } = require('./helpers/authHelper');

jest.mock('../src/config/prisma', () => mockPrisma);

const app = require('../src/app');

describe('Auth & Users API', () => {
  test('POST /api/auth/register inscrit un utilisateur MEMBER avec mot de passe hashé', async () => {
    const createdUser = makeUser({ id: 10, email: 'nouveau@smarttask.ma', role: 'MEMBER' });
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    mockPrisma.user.create.mockResolvedValueOnce(createdUser);
    mockPrisma.activityLog.create.mockResolvedValueOnce({});

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Nouveau Membre',
        email: 'nouveau@smarttask.ma',
        password: 'Password123',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('nouveau@smarttask.ma');
    expect(res.body.user.role).toBe('MEMBER');

    const createCall = mockPrisma.user.create.mock.calls[0][0];
    expect(createCall.data.password).not.toBe('Password123');
    expect(createCall.data.role).toBe('MEMBER');
  });

  test('POST /api/auth/register rejette un mot de passe faible', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test',
        email: 'test@smarttask.ma',
        password: 'weak',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  test('POST /api/auth/register renvoie 409 si email déjà existant', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(makeUser());

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Amine',
        email: 'amine@smarttask.ma',
        password: 'Password123',
      });

    expect(res.statusCode).toBe(409);
  });

  test('POST /api/auth/login authentifie un compte actif', async () => {
    const hash = await bcrypt.hash('Secret123', 4);
    mockPrisma.user.findUnique.mockResolvedValueOnce(makeUser({ password: hash }));
    mockPrisma.activityLog.create.mockResolvedValueOnce({});

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'amine@smarttask.ma', password: 'Secret123' });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test('POST /api/auth/login bloque un compte désactivé', async () => {
    const hash = await bcrypt.hash('Secret123', 4);
    mockPrisma.user.findUnique.mockResolvedValueOnce(makeUser({ password: hash, isActive: false }));

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'amine@smarttask.ma', password: 'Secret123' });

    expect(res.statusCode).toBe(403);
  });

  test('GET /api/auth/me renvoie 401 sans jeton Bearer', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  test('GET /api/auth/me renvoie le profil courant avec jeton valide', async () => {
    const user = makeUser();
    mockPrisma.user.findUnique.mockResolvedValueOnce(user);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${makeToken(user)}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });
});
