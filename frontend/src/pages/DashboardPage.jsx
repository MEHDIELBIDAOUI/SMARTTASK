import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  ListChecks,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import Spinner from '../components/Spinner';
import Avatar from '../components/Avatar';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { dashboardService } from '../services';
import { formatDate, formatRelativeTime, isTaskOverdue } from '../utils/formatters';
import { getPriorityMeta, getStatusMeta } from '../utils/constants';

function KpiCard({ label, value, icon: Icon, iconBg, subtitle }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    dashboardService
      .stats()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Impossible de charger les statistiques.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner label="Chargement du tableau de bord..." />;
  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const { summary, tasksByStatus, tasksByPriority, projectProgress, upcomingTasks, recentActivities } = data;

  const statusChartData = tasksByStatus.map((item) => ({
    ...item,
    color: getStatusMeta(item.status).chartColor,
  }));

  const priorityChartData = tasksByPriority.map((item) => ({
    ...item,
    color: getPriorityMeta(item.priority).chartColor,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tableau de bord</h1>
          <p className="mt-1 text-sm text-slate-500">
            Vue d’ensemble de l’avancement de vos projets et de la charge de travail.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/kanban" className="btn-secondary">
            Voir le Kanban
          </Link>
          <Link to="/tasks" className="btn-primary">
            Gérer les tâches
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Projets"
          value={summary.totalProjects}
          icon={FolderKanban}
          iconBg="bg-indigo-50 text-indigo-600"
        />
        <KpiCard
          label="Tâches totales"
          value={summary.totalTasks}
          icon={ListChecks}
          iconBg="bg-slate-100 text-slate-700"
        />
        <KpiCard
          label="Terminées"
          value={summary.doneTasks}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <KpiCard
          label="En cours"
          value={summary.inProgressTasks}
          icon={Clock}
          iconBg="bg-amber-50 text-amber-600"
        />
        <KpiCard
          label="En retard"
          value={summary.overdueTasks}
          icon={AlertTriangle}
          iconBg="bg-rose-50 text-rose-600"
        />
        <KpiCard
          label="Avancement"
          value={`${summary.completionRate}%`}
          icon={TrendingUp}
          iconBg="bg-sky-50 text-sky-600"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">Tâches par statut</h2>
          <p className="text-xs text-slate-500 mt-0.5">Répartition actuelle entre les colonnes Kanban</p>
          <div className="mt-4 h-64 flex flex-col sm:flex-row items-center">
            {summary.totalTasks === 0 ? (
              <div className="w-full text-center text-sm text-slate-400">Aucune donnée à afficher.</div>
            ) : (
              <>
                <div className="h-56 w-full sm:w-3/5">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {statusChartData.map((entry) => (
                          <Cell key={entry.status} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} tâche(s)`, 'Total']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full sm:w-2/5 space-y-2.5 px-2">
                  {statusChartData.map((item) => (
                    <div key={item.status} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        {item.label}
                      </span>
                      <span className="font-semibold text-slate-900">{item.count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">Tâches par priorité</h2>
          <p className="text-xs text-slate-500 mt-0.5">Distribution des niveaux d’urgence</p>
          <div className="mt-4 h-64">
            {summary.totalTasks === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Aucune donnée à afficher.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityChartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [`${value} tâche(s)`, 'Total']} cursor={{ fill: '#F1F5F9' }} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {priorityChartData.map((entry) => (
                      <Cell key={entry.priority} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900">Progression des projets</h2>
              <Link to="/projects" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
                Tous les projets <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {projectProgress.length === 0 ? (
              <p className="text-sm text-slate-400">Aucun projet accessible pour le moment.</p>
            ) : (
              <div className="space-y-4">
                {projectProgress.map((p) => (
                  <Link
                    key={p.id}
                    to={`/projects/${p.id}`}
                    className="block rounded-xl border border-slate-100 p-3.5 hover:border-brand-200 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-slate-800 truncate">{p.name}</span>
                      <span className="text-xs font-semibold text-brand-700">
                        {p.doneTasks}/{p.totalTasks} · {p.progress}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-600 transition-all"
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Échéances proches & retards</h2>
            {upcomingTasks.length === 0 ? (
              <p className="text-sm text-slate-400">Aucune tâche urgente dans les 7 prochains jours.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingTasks.map((task) => (
                  <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">{task.project?.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                      <span
                        className={`text-xs font-medium ${
                          isTaskOverdue(task) ? 'text-rose-600' : 'text-slate-600'
                        }`}
                      >
                        {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-900">Activités récentes</h2>
          </div>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-400">Aucune activité enregistrée.</p>
          ) : (
            <div className="space-y-4">
              {recentActivities.map((act) => (
                <div key={act.id} className="flex gap-3">
                  <Avatar user={act.user} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-700 leading-relaxed">{act.description}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {formatRelativeTime(act.createdAt)}
                      {act.project?.name ? ` · ${act.project.name}` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
