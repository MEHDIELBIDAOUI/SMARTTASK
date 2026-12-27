const request = require('supertest');
const mockPrisma = require('./helpers/mockPrisma');
const { makeUser, makeToken } = require('./helpers/authHelper');

jest.mock('../src/config/prisma', () => mockPrisma);

const app = require('../src/app');

describe('Health, Metrics, Dashboard & Admin API', () => {
  test('GET /health/live répond 200', async () => {
    const res = await request(app).get('/health/live');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('GET /health/ready répond 200 quand PostgreSQL est disponible', async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    const res = await request(app).get('/health/ready');
    expect(res.statusCode).toBe(200);
    expect(res.body.database).toBe('connected');
  });

  test('GET /health/ready répond 503 quand PostgreSQL est indisponible', async () => {
    mockPrisma.$queryRaw.mockRejectedValueOnce(new Error('DB down'));
    const res = await request(app).get('/health/ready');
    expect(res.statusCode).toBe(503);
    expect(res.body.database).toBe('disconnected');
  });

  test('GET /metrics expose les métriques Prometheus', async () => {
    const res = await request(app).get('/metrics');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('smarttask_http_requests_total');
  });

  test('GET /api/dashboard/stats renvoie les agrégations', async () => {
    const admin = makeUser();
    mockPrisma.user.findUnique.mockResolvedValueOnce(admin);
    mockPrisma.project.findMany.mockResolvedValueOnce([
      { id: 1, name: 'P1', status: 'ACTIVE', endDate: null, tasks: [{ status: 'DONE' }, { status: 'TODO' }] },
    ]);
    mockPrisma.task.groupBy
      .mockResolvedValueOnce([
        { status: 'DONE', _count: { _all: 1 } },
        { status: 'TODO', _count: { _all: 1 } },
      ])
      .mockResolvedValueOnce([{ priority: 'HIGH', _count: { _all: 2 } }]);
    mockPrisma.task.count.mockResolvedValueOnce(0);
    mockPrisma.task.findMany.mockResolvedValueOnce([]);
    mockPrisma.activityLog.findMany.mockResolvedValueOnce([]);
    mockPrisma.notification.count.mockResolvedValueOnce(3);

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${makeToken(admin)}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.summary.completionRate).toBe(50);
    expect(res.body.summary.unreadNotifications).toBe(3);
  });

  test('GET /api/admin/stats interdit aux non-administrateurs', async () => {
    const manager = makeUser({ id: 2, role: 'MANAGER' });
    mockPrisma.user.findUnique.mockResolvedValueOnce(manager);

    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${makeToken(manager)}`);

    expect(res.statusCode).toBe(403);
  });

  test('PATCH /api/admin/users/:id/status empêche un admin de se désactiver', async () => {
    const admin = makeUser({ id: 1, role: 'ADMIN' });
    mockPrisma.user.findUnique.mockResolvedValueOnce(admin);

    const res = await request(app)
      .patch('/api/admin/users/1/status')
      .set('Authorization', `Bearer ${makeToken(admin)}`)
      .send({ isActive: false });

    expect(res.statusCode).toBe(400);
  });
});
