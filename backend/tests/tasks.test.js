const request = require('supertest');
const mockPrisma = require('./helpers/mockPrisma');
const { makeUser, makeToken } = require('./helpers/authHelper');

jest.mock('../src/config/prisma', () => mockPrisma);

const app = require('../src/app');

describe('Tasks, Kanban & Comments API', () => {
  test('POST /api/tasks crée une tâche et notifie le responsable affecté', async () => {
    const manager = makeUser({ id: 2, role: 'MANAGER' });
    const assignee = makeUser({ id: 3, role: 'MEMBER', name: 'Youssef' });

    mockPrisma.user.findUnique
      .mockResolvedValueOnce(manager)
      .mockResolvedValueOnce(assignee);
    mockPrisma.project.findUnique.mockResolvedValueOnce({
      id: 1,
      name: 'SmartTask v1',
      managerId: 2,
      members: [{ userId: 2 }, { userId: 3 }],
    });
    mockPrisma.projectMember.upsert.mockResolvedValueOnce({});
    mockPrisma.task.create.mockResolvedValueOnce({
      id: 42,
      title: 'Configurer Prometheus',
      description: 'Ajouter /metrics',
      status: 'TODO',
      priority: 'HIGH',
      dueDate: null,
      projectId: 1,
      assignedToId: 3,
      createdById: 2,
      project: { id: 1, name: 'SmartTask v1', managerId: 2, status: 'ACTIVE' },
      assignedTo: assignee,
      createdBy: manager,
      _count: { comments: 0 },
    });
    mockPrisma.activityLog.create.mockResolvedValueOnce({});
    mockPrisma.notification.create.mockResolvedValueOnce({});

    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${makeToken(manager)}`)
      .send({
        title: 'Configurer Prometheus',
        description: 'Ajouter /metrics',
        priority: 'HIGH',
        projectId: 1,
        assignedToId: 3,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.task.id).toBe(42);
    expect(mockPrisma.notification.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.notification.create.mock.calls[0][0].data.type).toBe('TASK_ASSIGNED');
  });

  test('PATCH /api/tasks/:id/status déplace une tâche Kanban et déclenche une notification', async () => {
    const member = makeUser({ id: 3, role: 'MEMBER', name: 'Youssef' });
    mockPrisma.user.findUnique.mockResolvedValueOnce(member);
    mockPrisma.task.findUnique.mockResolvedValueOnce({
      id: 42,
      title: 'Configurer Prometheus',
      status: 'TODO',
      projectId: 1,
      assignedToId: 3,
      createdById: 2,
      project: { id: 1, name: 'SmartTask v1', managerId: 2 },
    });
    mockPrisma.project.findUnique.mockResolvedValueOnce({
      id: 1,
      name: 'SmartTask v1',
      managerId: 2,
      members: [{ userId: 3 }],
    });
    mockPrisma.task.update.mockResolvedValueOnce({
      id: 42,
      title: 'Configurer Prometheus',
      status: 'DONE',
      priority: 'HIGH',
      projectId: 1,
      assignedToId: 3,
      createdById: 2,
    });
    mockPrisma.activityLog.create.mockResolvedValueOnce({});
    mockPrisma.notification.create.mockResolvedValueOnce({});

    const res = await request(app)
      .patch('/api/tasks/42/status')
      .set('Authorization', `Bearer ${makeToken(member)}`)
      .send({ status: 'DONE', position: 0 });

    expect(res.statusCode).toBe(200);
    expect(res.body.task.status).toBe('DONE');
    expect(mockPrisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'STATUS_CHANGED',
          userId: 2,
        }),
      })
    );
  });

  test('POST /api/tasks/:id/comments ajoute un commentaire', async () => {
    const member = makeUser({ id: 3, role: 'MEMBER', name: 'Youssef' });
    mockPrisma.user.findUnique.mockResolvedValueOnce(member);
    mockPrisma.task.findUnique.mockResolvedValueOnce({
      id: 42,
      title: 'Configurer Prometheus',
      projectId: 1,
      assignedToId: 3,
      createdById: 2,
      project: { id: 1, name: 'SmartTask v1', managerId: 2 },
    });
    mockPrisma.project.findUnique.mockResolvedValueOnce({
      id: 1,
      managerId: 2,
      members: [{ userId: 3 }],
    });
    mockPrisma.comment.create.mockResolvedValueOnce({
      id: 7,
      content: 'Métriques exposées avec succès !',
      taskId: 42,
      userId: 3,
      user: member,
    });
    mockPrisma.activityLog.create.mockResolvedValueOnce({});
    mockPrisma.notification.create.mockResolvedValueOnce({});

    const res = await request(app)
      .post('/api/tasks/42/comments')
      .set('Authorization', `Bearer ${makeToken(member)}`)
      .send({ content: 'Métriques exposées avec succès !' });

    expect(res.statusCode).toBe(201);
    expect(res.body.comment.content).toBe('Métriques exposées avec succès !');
  });

  test('GET /api/tasks retourne les résultats paginés', async () => {
    const admin = makeUser();
    mockPrisma.user.findUnique.mockResolvedValueOnce(admin);
    mockPrisma.task.findMany.mockResolvedValueOnce([{ id: 1, title: 'Tâche 1' }]);
    mockPrisma.task.count.mockResolvedValueOnce(25);

    const res = await request(app)
      .get('/api/tasks?status=TODO&priority=HIGH&page=2&limit=10')
      .set('Authorization', `Bearer ${makeToken(admin)}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.pagination).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
  });
});
