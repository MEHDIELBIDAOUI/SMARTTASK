export const STATUS_OPTIONS = [
  { value: 'TODO', label: 'À faire', color: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200', dot: 'bg-slate-400', chartColor: '#94A3B8' },
  { value: 'IN_PROGRESS', label: 'En cours', color: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200', dot: 'bg-amber-500', chartColor: '#F59E0B' },
  { value: 'DONE', label: 'Terminé', color: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200', dot: 'bg-emerald-500', chartColor: '#10B981' },
];

export const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Faible', color: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200', chartColor: '#0EA5E9' },
  { value: 'MEDIUM', label: 'Moyenne', color: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200', chartColor: '#F59E0B' },
  { value: 'HIGH', label: 'Élevée', color: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200', chartColor: '#F43F5E' },
];

export const PROJECT_STATUS_OPTIONS = [
  { value: 'PLANNED', label: 'Planifié', color: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200' },
  { value: 'ACTIVE', label: 'En cours', color: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200' },
  { value: 'COMPLETED', label: 'Terminé', color: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' },
  { value: 'ARCHIVED', label: 'Archivé', color: 'bg-zinc-100 text-zinc-600 ring-1 ring-inset ring-zinc-200' },
];

export const ROLE_OPTIONS = [
  { value: 'ADMIN', label: 'Administrateur', color: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-200' },
  { value: 'MANAGER', label: 'Chef de projet', color: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200' },
  { value: 'MEMBER', label: 'Membre', color: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200' },
];

export const NOTIFICATION_LABELS = {
  TASK_ASSIGNED: { label: 'Affectation', color: 'bg-indigo-50 text-indigo-700' },
  STATUS_CHANGED: { label: 'Statut', color: 'bg-amber-50 text-amber-700' },
  COMMENT_ADDED: { label: 'Commentaire', color: 'bg-sky-50 text-sky-700' },
  DEADLINE_REMINDER: { label: 'Rappel', color: 'bg-orange-50 text-orange-700' },
  TASK_OVERDUE: { label: 'Retard', color: 'bg-rose-50 text-rose-700' },
};

export const AVATAR_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6'];

export const getStatusMeta = (status) =>
  STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0];

export const getPriorityMeta = (priority) =>
  PRIORITY_OPTIONS.find((p) => p.value === priority) || PRIORITY_OPTIONS[1];

export const getProjectStatusMeta = (status) =>
  PROJECT_STATUS_OPTIONS.find((s) => s.value === status) || PROJECT_STATUS_OPTIONS[1];

export const getRoleMeta = (role) =>
  ROLE_OPTIONS.find((r) => r.value === role) || ROLE_OPTIONS[2];
