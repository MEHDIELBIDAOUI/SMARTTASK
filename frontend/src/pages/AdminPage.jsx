import { useCallback, useEffect, useState } from 'react';
import { Users, FolderKanban, ListChecks, MessageSquare, ShieldCheck, Activity } from 'lucide-react';
import Spinner from '../components/Spinner';
import Avatar from '../components/Avatar';
import { adminService, userService } from '../services';
import { ROLE_OPTIONS } from '../utils/constants';
import { formatDate, formatRelativeTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, actRes] = await Promise.all([
        adminService.stats(),
        userService.list(),
        adminService.activities({ limit: 20 }),
      ]);
      setStats(statsRes);
      setUsers(usersRes.users);
      setActivities(actRes.activities);
    } catch (err) {
      toast.error(err.message || 'Impossible de charger les données d’administration.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRoleChange = async (userId, role) => {
    try {
      await adminService.updateUserRole(userId, role);
      toast.success('Rôle mis à jour.');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleStatus = async (user) => {
    try {
      await adminService.updateUserStatus(user.id, !user.isActive);
      toast.success(user.isActive ? 'Compte désactivé.' : 'Compte réactivé.');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading || !stats) return <Spinner label="Chargement de l’administration..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Administration</h1>
          <p className="text-sm text-slate-500">Gestion des utilisateurs, rôles, statistiques globales et journal d’audit.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Utilisateurs actifs</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {stats.users.active}<span className="text-sm font-normal text-slate-400">/{stats.users.total}</span>
            </p>
          </div>
          <Users className="h-8 w-8 text-indigo-500 bg-indigo-50 p-1.5 rounded-lg" />
        </div>
        <div className="card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Projets globaux</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.projects.total}</p>
          </div>
          <FolderKanban className="h-8 w-8 text-sky-500 bg-sky-50 p-1.5 rounded-lg" />
        </div>
        <div className="card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Tâches ({stats.tasks.completionRate}%)</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.tasks.total}</p>
          </div>
          <ListChecks className="h-8 w-8 text-emerald-500 bg-emerald-50 p-1.5 rounded-lg" />
        </div>
        <div className="card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Commentaires</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.comments.total}</p>
          </div>
          <MessageSquare className="h-8 w-8 text-amber-500 bg-amber-50 p-1.5 rounded-lg" />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Utilisateurs ({users.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Utilisateur</th>
                <th className="px-5 py-3">Rôle</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3">Tâches</th>
                <th className="px-5 py-3">Inscription</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar user={u} size="sm" />
                        <div>
                          <p className="font-medium text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        className="input !py-1.5 !text-xs w-40"
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`badge ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                            : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'
                        }`}
                      >
                        {u.isActive ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u._count?.assignedTasks ?? 0}</td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleToggleStatus(u)}
                        className="btn-secondary !px-3 !py-1.5 !text-xs"
                      >
                        {u.isActive ? 'Désactiver' : 'Activer'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-900">Journal des activités système</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {activities.map((act) => (
            <div key={act.id} className="flex items-center justify-between gap-4 py-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar user={act.user} size="sm" />
                <div className="min-w-0">
                  <p className="text-slate-800 truncate">{act.description}</p>
                  <p className="text-xs text-slate-400">
                    {act.action} {act.project?.name ? `· ${act.project.name}` : ''}
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{formatRelativeTime(act.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
