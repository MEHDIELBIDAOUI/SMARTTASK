import { useEffect, useState } from 'react';
import Modal from './Modal';
import { PROJECT_STATUS_OPTIONS } from '../utils/constants';
import { toInputDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export default function ProjectModal({ isOpen, onClose, onSubmit, project = null, users = [] }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'ACTIVE',
    startDate: '',
    endDate: '',
    managerId: '',
    memberIds: [],
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (project) {
      setForm({
        name: project.name || '',
        description: project.description || '',
        status: project.status || 'ACTIVE',
        startDate: toInputDate(project.startDate),
        endDate: toInputDate(project.endDate),
        managerId: project.managerId || '',
        memberIds: (project.members || []).map((m) => m.id),
      });
    } else {
      setForm({
        name: '',
        description: '',
        status: 'ACTIVE',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '',
        managerId: user?.id || '',
        memberIds: user?.id ? [user.id] : [],
      });
    }
  }, [isOpen, project, user]);

  const toggleMember = (id) => {
    setForm((prev) => {
      const exists = prev.memberIds.includes(id);
      return {
        ...prev,
        memberIds: exists ? prev.memberIds.filter((mid) => mid !== id) : [...prev.memberIds, id],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Le nom du projet est requis.');
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError('La date de fin doit être postérieure à la date de début.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        status: form.status,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        ...(user?.role === 'ADMIN' && form.managerId ? { managerId: Number(form.managerId) } : {}),
        ...(!project ? { memberIds: form.memberIds } : {}),
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Impossible d’enregistrer le projet.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={project ? 'Modifier le projet' : 'Nouveau projet'}
      subtitle={project ? 'Mettez à jour les informations du projet.' : 'Définissez le cadre, les dates et l’équipe du projet.'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="label" htmlFor="project-name">Nom du projet *</label>
          <input
            id="project-name"
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ex. Migration Kubernetes EMSI"
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="project-desc">Description</label>
          <textarea
            id="project-desc"
            className="input min-h-[88px]"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Objectifs, livrables et contexte du projet..."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="project-status">Statut</label>
            <select
              id="project-status"
              className="input"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {PROJECT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="project-start">Date de début</label>
            <input
              id="project-start"
              type="date"
              className="input"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="project-end">Date de fin</label>
            <input
              id="project-end"
              type="date"
              className="input"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </div>
        </div>

        {user?.role === 'ADMIN' && (
          <div>
            <label className="label" htmlFor="project-manager">Responsable du projet</label>
            <select
              id="project-manager"
              className="input"
              value={form.managerId}
              onChange={(e) => setForm({ ...form, managerId: e.target.value })}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role === 'ADMIN' ? 'Admin' : u.role === 'MANAGER' ? 'Chef de projet' : 'Membre'})
                </option>
              ))}
            </select>
          </div>
        )}

        {!project && users.length > 0 && (
          <div>
            <span className="label">Membres initiaux</span>
            <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
              {users.map((u) => (
                <label
                  key={u.id}
                  className="flex cursor-pointer items-center justify-between px-3 py-2 text-sm hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-800">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    checked={form.memberIds.includes(u.id)}
                    onChange={() => toggleMember(u.id)}
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Enregistrement...' : project ? 'Enregistrer' : 'Créer le projet'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
