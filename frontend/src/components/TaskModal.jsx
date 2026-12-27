import { useEffect, useState } from 'react';
import Modal from './Modal';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '../utils/constants';
import { toInputDate } from '../utils/formatters';

export default function TaskModal({
  isOpen,
  onClose,
  onSubmit,
  task = null,
  projects = [],
  users = [],
  defaultProjectId = '',
  defaultStatus = 'TODO',
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    projectId: '',
    assignedToId: '',
    priority: 'MEDIUM',
    status: 'TODO',
    dueDate: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        projectId: task.projectId || '',
        assignedToId: task.assignedToId || '',
        priority: task.priority || 'MEDIUM',
        status: task.status || 'TODO',
        dueDate: toInputDate(task.dueDate),
      });
    } else {
      setForm({
        title: '',
        description: '',
        projectId: defaultProjectId || projects[0]?.id || '',
        assignedToId: '',
        priority: 'MEDIUM',
        status: defaultStatus || 'TODO',
        dueDate: '',
      });
    }
  }, [isOpen, task, defaultProjectId, defaultStatus, projects]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Le titre de la tâche est requis.');
      return;
    }
    if (!task && !form.projectId) {
      setError('Veuillez sélectionner un projet.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate || null,
        assignedToId: form.assignedToId ? Number(form.assignedToId) : null,
        ...(!task ? { projectId: Number(form.projectId) } : {}),
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Impossible d’enregistrer la tâche.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task ? 'Modifier la tâche' : 'Nouvelle tâche'}
      subtitle="Renseignez la priorité, le responsable et la date limite."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="label" htmlFor="task-title">Titre *</label>
          <input
            id="task-title"
            className="input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Ex. Configurer l’analyse Trivy dans GitHub Actions"
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="task-desc">Description</label>
          <textarea
            id="task-desc"
            className="input min-h-[88px]"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Critères d’acceptation et détails techniques..."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="task-project">Projet associé *</label>
            <select
              id="task-project"
              className="input"
              value={form.projectId}
              disabled={Boolean(task)}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
              required={!task}
            >
              <option value="">Sélectionner un projet</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="task-assignee">Responsable</label>
            <select
              id="task-assignee"
              className="input"
              value={form.assignedToId}
              onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}
            >
              <option value="">Non affectée</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="task-status">Statut</label>
            <select
              id="task-status"
              className="input"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="task-priority">Priorité</label>
            <select
              id="task-priority"
              className="input"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="task-due">Date limite</label>
            <input
              id="task-due"
              type="date"
              className="input"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Enregistrement...' : task ? 'Enregistrer' : 'Créer la tâche'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
