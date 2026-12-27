# SmartTask — Plateforme intelligente de gestion des tâches et des projets

[![Build Status](https://dev.azure.com/mehdi-elbidaoui/SMARTTASK/_apis/build/status%2FMEHDIELBIDAOUI.SMARTTASK?branchName=main)](https://dev.azure.com/mehdi-elbidaoui/SMARTTASK/_build/latest?definitionId=1&branchName=main)

Application Web **Full Stack** (React, Node.js/Express, PostgreSQL/Prisma) accompagnée d'une **chaîne DevOps complète** réalisée dans le cadre du projet DevOps EMSI.

---

## Fonctionnalités couvertes

- **Authentification & Utilisateurs** : inscription, connexion, déconnexion, JWT, hashage `bcrypt`, gestion du profil, changement de mot de passe, rôles (`ADMIN`, `MANAGER`, `MEMBER`) et contrôle d'accès RBAC.
- **Gestion des projets** : création, modification, suppression, dates de début/fin, responsable, gestion des membres et suivi du taux d'avancement.
- **Gestion des tâches** : CRUD complet, affectation, priorités (`Faible`, `Moyenne`, `Élevée`), statuts (`À faire`, `En cours`, `Terminé`), filtres, recherche, tri par date limite et pagination.
- **Tableau Kanban** : glisser-déposer (drag-and-drop) et boutons accessibles entre les 3 colonnes avec mise à jour immédiate de l'API.
- **Notifications** : affectation, changement de statut, nouveau commentaire, rappels avant échéance (24 h) et alertes de retard (avec déduplication).
- **Commentaires & Collaboration** : historique des commentaires par tâche avec auteur/rôle et journal des activités récentes.
- **Tableau de bord & Statistiques** : KPI globaux, graphiques interactifs (tâches par statut et par priorité), progression par projet et échéances imminentes.
- **Administration** : liste des utilisateurs, activation/désactivation de compte, gestion des rôles, statistiques globales et journal d'audit.

---

## Architecture technique

- **Frontend** : React 18, Vite 6, Tailwind CSS, React Router 7, Recharts, Lucide React (`frontend/`).
- **Backend** : Node.js, Express 4, Prisma ORM, Zod, Helmet, CORS, Pino (logs JSON), `prom-client` (métriques Prometheus) (`backend/`).
- **Base de données** : PostgreSQL 16 (`backend/prisma/schema.prisma`, `database/migrations/001_init.sql`).
- **Conteneurisation** : Dockerfiles multi-stage non-root + Docker Compose (`docker/docker-compose.yml`).
- **CI/CD** : GitHub Actions (`.github/workflows/ci-cd.yml`) — Lint → Tests & couverture → SonarQube → Docker Build → Trivy Scan → Push GHCR → Staging → Validation manuelle → Production avec rollback automatique.
- **IaC & Config** : Terraform AWS (`infrastructure/terraform/`) et Ansible (`infrastructure/ansible/`).
- **Orchestration** : Kubernetes (`kubernetes/`) — Namespace, StatefulSet PostgreSQL, Deployments non-root avec probes, ConfigMaps, Secret templates, Ingress TLS, HPA.
- **Observabilité** : Prometheus, Alertmanager, Grafana (dashboard préconfiguré), Loki et Promtail (`monitoring/`).

---

## Démarrage rapide avec Docker Compose

```bash
cp .env.example .env
# Adapter les mots de passe et JWT_SECRET dans .env

# Application complète (PostgreSQL + Backend + Frontend)
docker compose -f docker/docker-compose.yml up -d --build

# Avec la stack de monitoring (Prometheus + Alertmanager + Grafana + Loki + Promtail)
docker compose -f docker/docker-compose.yml --profile monitoring up -d --build
```

Accès locaux :
- **Frontend** : http://localhost:8080
- **API Backend** : http://localhost:5000/api (Santé : `/health/live`, `/health/ready`, Métriques : `/metrics`)
- **Prometheus** : http://localhost:9090
- **Grafana** : http://localhost:3000 (identifiants définis dans `.env`)
- **Alertmanager** : http://localhost:9093
- **Loki** : http://localhost:3100

### Comptes de démonstration (créés par `prisma/seed.js`)
| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | `admin@smarttask.ma` | `Admin@2026!` |
| Chef de projet | `sara.benali@smarttask.ma` | `Manager@2026!` |
| Membre | `youssef.tazi@smarttask.ma` | `Member@2026!` |

---

## Développement local (sans Docker)

```bash
# Backend
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev

# Frontend (dans un autre terminal)
cd frontend
npm install
npm run dev
```

### Tests et qualité
```bash
cd backend
npm run lint
npm run test:coverage

cd frontend
npm run lint
npm run build
```

---

## Endpoints API REST principaux

| Méthode | Endpoint | Rôle / Description |
|---|---|---|
| `POST` | `/api/auth/register` | Inscription (rôle `MEMBER`) |
| `POST` | `/api/auth/login` | Connexion et émission JWT |
| `POST` | `/api/auth/logout` | Déconnexion |
| `GET` | `/api/auth/me` | Profil connecté |
| `GET` | `/api/users` | Liste des utilisateurs |
| `PUT` | `/api/users/me` | Mise à jour du profil |
| `PUT` | `/api/users/me/password` | Modification du mot de passe |
| `GET` / `POST` | `/api/projects` | Lister / Créer un projet (`ADMIN`, `MANAGER`) |
| `GET` / `PUT` / `DELETE` | `/api/projects/:id` | Consulter / Modifier / Supprimer |
| `POST` / `DELETE` | `/api/projects/:id/members` | Gérer les membres d'un projet |
| `GET` / `POST` | `/api/tasks` | Lister (filtré/paginé) / Créer une tâche |
| `GET` / `PUT` / `DELETE` | `/api/tasks/:id` | Consulter / Modifier / Supprimer |
| `PATCH` | `/api/tasks/:id/status` | Déplacer une tâche sur le Kanban |
| `GET` / `POST` | `/api/tasks/:id/comments` | Historique / Ajout de commentaire |
| `GET` | `/api/notifications` | Notifications utilisateur |
| `PATCH` | `/api/notifications/:id/read` | Marquer comme lue |
| `GET` | `/api/dashboard/stats` | Statistiques et graphiques |
| `GET` | `/api/admin/stats` | Statistiques globales (`ADMIN`) |
| `GET` | `/api/admin/activities` | Journal d'audit (`ADMIN`) |
| `PATCH` | `/api/admin/users/:id/status` | Activer/désactiver un compte (`ADMIN`) |
| `PATCH` | `/api/admin/users/:id/role` | Changer le rôle (`ADMIN`) |

---

## Rollback rapide (< 5 minutes)

Voir [kubernetes/README.md](kubernetes/README.md) pour la procédure complète :
```bash
kubectl -n smarttask rollout undo deployment/smarttask-backend
kubectl -n smarttask rollout undo deployment/smarttask-frontend
```
