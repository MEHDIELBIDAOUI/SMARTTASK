const request = require('supertest');
const mockPrisma = require('./helpers/mockPrisma');
const { makeUser, makeToken } = require('./helpers/authHelper');

jest.mock('../src/config/prisma', () => mockPrisma);

const app = require('../src/app');

describe('Projects API & RBAC', () => {
  test('POST /api/projects interdit la création à un MEMBER', async () => {
    const member = makeUser({ id: 3, role: 'MEMBER' });
    mockPrisma.user.findUnique.mockResolvedValueOnce(member);

    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${makeToken(member)}`)
      .send({ name: 'Projet non autorisé' });

    expect(res.statusCode).toBe(403);
  });

  test('POST /api/projects permet à un MANAGER de créer un projet', async () => {
    const manager = makeUser({ id: 2, role: 'MANAGER' });
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(manager)
      .mockResolvedValueOnce(manager);
    mockPrisma.project.create.mockResolvedValueOnce({
      id: 100,
      name: 'SmartTask DevOps',
      description: 'Migration Kubernetes',
      status: 'ACTIVE',
      startDate: null,
      endDate: null,
      managerId: 2,
      manager,
      members: [{ user: manager, joinedAt: new Date() }],
      tasks: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    mockPrisma.activityLog.create.mockResolvedValueOnce({});

    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${makeToken(manager)}`)
      .send({ name: 'SmartTask DevOps', description: 'Migration Kubernetes' });

    expect(res.statusCode).toBe(201);
    expect(res.body.project.name).toBe('SmartTask DevOps');
    expect(res.body.project.stats.progress).toBe(0);
  });

  test('GET /api/projects calcule correctement la progression', async () => {
    const admin = makeUser();
    mockPrisma.user.findUnique.mockResolvedValueOnce(admin);
    mockPrisma.project.findMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Projet Alpha',
        description: null,
        status: 'ACTIVE',
        startDate: null,
        endDate: null,
        managerId: 1,
        manager: admin,
        members: [],
        tasks: [
          { id: 1, status: 'DONE', dueDate: null },
          { id: 2, status: 'IN_PROGRESS', dueDate: new Date('2020-01-01T00:00:00Z') },
        ],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${makeToken(admin)}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.projects[0].stats).toEqual({
      totalTasks: 2,
      todoTasks: 0,
      inProgressTasks: 1,
      doneTasks: 1,
      overdueTasks: 1,
      progress: 50,
    });
  });

  test('DELETE /api/projects/:id rejette les identifiants non numériques', async () => {
    const admin = makeUser();
    mockPrisma.user.findUnique.mockResolvedValueOnce(admin);

    const res = await request(app)
      .delete('/api/projects/abc')
      .set('Authorization', `Bearer ${makeToken(admin)}`);

    expect(res.statusCode).toBe(400);
  });
});
