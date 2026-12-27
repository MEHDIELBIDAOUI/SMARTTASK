const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  jobTitle: true,
  avatarColor: true,
  createdAt: true,
  updatedAt: true,
};

const BRIEF_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  jobTitle: true,
  avatarColor: true,
  isActive: true,
};

const STATUS_LABELS = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminé',
};

const PRIORITY_LABELS = {
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
};

const ROLE_LABELS = {
  ADMIN: 'Administrateur',
  MANAGER: 'Chef de projet',
  MEMBER: 'Membre',
};

module.exports = {
  PUBLIC_USER_SELECT,
  BRIEF_USER_SELECT,
  STATUS_LABELS,
  PRIORITY_LABELS,
  ROLE_LABELS,
};
