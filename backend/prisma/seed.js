const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const daysFromNow = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date;
};

async function main() {
  console.log('Initialisation des données de démonstration SmartTask...');

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@2026!';
  const managerPassword = process.env.SEED_MANAGER_PASSWORD || 'Manager@2026!';
  const memberPassword = process.env.SEED_MEMBER_PASSWORD || 'Member@2026!';

  const [adminHash, managerHash, memberHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(managerPassword, 10),
    bcrypt.hash(memberPassword, 10),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@smarttask.ma' },
    update: {},
    create: {
      name: 'Amine El Idrissi',
      email: 'admin@smarttask.ma',
      password: adminHash,
      role: 'ADMIN',
      jobTitle: 'Administrateur Plateforme',
      avatarColor: '#4F46E5',
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'sara.benali@smarttask.ma' },
    update: {},
    create: {
      name: 'Sara Benali',
      email: 'sara.benali@smarttask.ma',
      password: managerHash,
      role: 'MANAGER',
      jobTitle: 'Cheffe de projet DevOps',
      avatarColor: '#0EA5E9',
    },
  });

  const member1 = await prisma.user.upsert({
    where: { email: 'youssef.tazi@smarttask.ma' },
    update: {},
    create: {
      name: 'Youssef Tazi',
      email: 'youssef.tazi@smarttask.ma',
      password: memberHash,
      role: 'MEMBER',
      jobTitle: 'Développeur Full Stack',
      avatarColor: '#10B981',
    },
  });

  const member2 = await prisma.user.upsert({
    where: { email: 'salma.chraibi@smarttask.ma' },
    update: {},
    create: {
      name: 'Salma Chraibi',
      email: 'salma.chraibi@smarttask.ma',
      password: memberHash,
      role: 'MEMBER',
      jobTitle: 'Ingénieure Cloud & SRE',
      avatarColor: '#F59E0B',
    },
  });

  const existingProjects = await prisma.project.count();
  if (existingProjects > 0) {
    console.log('Des projets existent déjà, seed ignoré.');
    return;
  }

  const project1 = await prisma.project.create({
    data: {
      name: 'Plateforme SmartTask v1',
      description: 'Développement complet de l’application Full Stack React, Node.js et PostgreSQL avec tableau Kanban et tableau de bord.',
      status: 'ACTIVE',
      startDate: daysFromNow(-20),
      endDate: daysFromNow(25),
      managerId: manager.id,
      members: {
        create: [
          { userId: admin.id },
          { userId: manager.id },
          { userId: member1.id },
          { userId: member2.id },
        ],
      },
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Infrastructure DevOps & CI/CD',
      description: 'Conteneurisation Docker, pipeline GitHub Actions, SonarQube, Trivy, Terraform, Ansible et déploiement Kubernetes.',
      status: 'ACTIVE',
      startDate: daysFromNow(-15),
      endDate: daysFromNow(30),
      managerId: manager.id,
      members: {
        create: [
          { userId: admin.id },
          { userId: manager.id },
          { userId: member2.id },
        ],
      },
    },
  });

  const project3 = await prisma.project.create({
    data: {
      name: 'Observabilité & Monitoring',
      description: 'Déploiement de Prometheus, Grafana, Alertmanager et Loki pour garantir une disponibilité de 99,5 %.',
      status: 'PLANNED',
      startDate: daysFromNow(-5),
      endDate: daysFromNow(40),
      managerId: admin.id,
      members: {
        create: [
          { userId: admin.id },
          { userId: member1.id },
          { userId: member2.id },
        ],
      },
    },
  });

  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        title: 'Concevoir le schéma PostgreSQL avec Prisma',
        description: 'Modéliser les tables users, projects, tasks, comments, notifications et activity_logs avec index.',
        status: 'DONE',
        priority: 'HIGH',
        dueDate: daysFromNow(-8),
        position: 0,
        projectId: project1.id,
        assignedToId: member1.id,
        createdById: manager.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Implémenter l’authentification JWT et RBAC',
        description: 'Sécuriser l’API REST avec bcrypt, JWT et contrôle d’accès par rôle (ADMIN, MANAGER, MEMBER).',
        status: 'DONE',
        priority: 'HIGH',
        dueDate: daysFromNow(-4),
        position: 1,
        projectId: project1.id,
        assignedToId: member1.id,
        createdById: manager.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Développer le tableau Kanban drag-and-drop',
        description: 'Permettre le glisser-déposer entre les colonnes À faire, En cours et Terminé avec mise à jour API.',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: daysFromNow(1),
        position: 0,
        projectId: project1.id,
        assignedToId: member1.id,
        createdById: manager.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Finaliser la page Dashboard et graphiques',
        description: 'Afficher le taux d’avancement global, les tâches par statut et par priorité.',
        status: 'TODO',
        priority: 'MEDIUM',
        dueDate: daysFromNow(-1),
        position: 0,
        projectId: project1.id,
        assignedToId: member2.id,
        createdById: manager.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Rédiger les Dockerfiles multi-stage non-root',
        description: 'Créer des images légères Alpine pour le frontend et le backend sans aucun secret intégré.',
        status: 'DONE',
        priority: 'HIGH',
        dueDate: daysFromNow(-3),
        position: 0,
        projectId: project2.id,
        assignedToId: member2.id,
        createdById: manager.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Configurer le pipeline GitHub Actions + Trivy',
        description: 'Automatiser lint, tests unitaires, SonarQube, build Docker, scan Trivy et déploiement staging.',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: daysFromNow(5),
        position: 0,
        projectId: project2.id,
        assignedToId: member2.id,
        createdById: admin.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Valider les manifestes Kubernetes et HPA',
        description: 'Vérifier les probes readiness/liveness, Ingress TLS, ConfigMaps, Secrets et rollback < 5 min.',
        status: 'TODO',
        priority: 'MEDIUM',
        dueDate: daysFromNow(12),
        position: 0,
        projectId: project2.id,
        assignedToId: member2.id,
        createdById: manager.id,
      },
    }),
    prisma.task.create({
      data: {
        title: 'Créer le dashboard Grafana SmartTask',
        description: 'Suivre le débit HTTP, les erreurs 5xx, la latence p95 (< 300 ms) et l’usage mémoire.',
        status: 'TODO',
        priority: 'LOW',
        dueDate: daysFromNow(18),
        position: 0,
        projectId: project3.id,
        assignedToId: member1.id,
        createdById: admin.id,
      },
    }),
  ]);

  await prisma.comment.createMany({
    data: [
      {
        content: 'Le schéma Prisma est déployé et les index sur tasks(status, priority, due_date) sont validés.',
        taskId: tasks[0].id,
        userId: member1.id,
      },
      {
        content: 'Pensez à vérifier le comportement de glisser-déposer sur mobile également.',
        taskId: tasks[2].id,
        userId: manager.id,
      },
      {
        content: 'Les images tournent bien avec un utilisateur non-root sur port non privilégié.',
        taskId: tasks[4].id,
        userId: admin.id,
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        type: 'TASK_ASSIGNED',
        title: 'Nouvelle tâche affectée',
        message: 'La tâche « Développer le tableau Kanban drag-and-drop » vous a été affectée.',
        userId: member1.id,
        taskId: tasks[2].id,
        projectId: project1.id,
      },
      {
        type: 'TASK_OVERDUE',
        title: 'Tâche en retard',
        message: 'La tâche « Finaliser la page Dashboard et graphiques » a dépassé sa date limite.',
        userId: member2.id,
        taskId: tasks[3].id,
        projectId: project1.id,
        dedupKey: `seed-overdue-${tasks[3].id}`,
      },
      {
        type: 'COMMENT_ADDED',
        title: 'Nouveau commentaire',
        message: 'Sara Benali a commenté la tâche « Développer le tableau Kanban drag-and-drop ».',
        userId: member1.id,
        taskId: tasks[2].id,
        projectId: project1.id,
      },
    ],
  });

  await prisma.activityLog.createMany({
    data: [
      {
        action: 'PROJECT_CREATED',
        entityType: 'PROJECT',
        entityId: project1.id,
        description: 'Création du projet « Plateforme SmartTask v1 ».',
        userId: manager.id,
        projectId: project1.id,
      },
      {
        action: 'PROJECT_CREATED',
        entityType: 'PROJECT',
        entityId: project2.id,
        description: 'Création du projet « Infrastructure DevOps & CI/CD ».',
        userId: manager.id,
        projectId: project2.id,
      },
      {
        action: 'TASK_STATUS_CHANGED',
        entityType: 'TASK',
        entityId: tasks[4].id,
        description: 'Statut de « Rédiger les Dockerfiles multi-stage non-root » passé à Terminé.',
        userId: member2.id,
        projectId: project2.id,
      },
      {
        action: 'COMMENT_ADDED',
        entityType: 'COMMENT',
        entityId: tasks[2].id,
        description: 'Nouveau commentaire sur « Développer le tableau Kanban drag-and-drop ».',
        userId: manager.id,
        projectId: project1.id,
      },
    ],
  });

  console.log('Seed SmartTask terminé avec succès.');
}

main()
  .catch((err) => {
    console.error('Erreur lors du seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
