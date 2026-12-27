import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, ListTodo, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Avatar from '../components/Avatar';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import TaskModal from '../components/TaskModal';
import TaskDetailModal from '../components/TaskDetailModal';
import ConfirmModal from '../components/ConfirmModal';
import { projectService, taskService, userService } from '../services';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '../utils/constants';
import { formatDate, isTaskOverdue } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';

export default function TasksPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await taskService.list({
        search: debouncedSearch,
        projectId: projectFilter,
        status: statusFilter,
        priority: priorityFilter,
        sortBy: 'dueDate',
        sortOrder,
        page,
        limit: 10,
      });
      setTasks(data.tasks);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(err.message || 'Impossible de charger les tâches.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, projectFilter, statusFilter, priorityFilter, sortOrder, page, toast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    projectService.list().then((d) => setProjects(d.projects)).catch(() => {});
    userService.list().then((d) => setUsers(d.users)).catch(() => {});
  }, []);

  const handleSave = async (payload) => {
    if (editingTask) {
      await taskService.update(editingTask.id, payload);
      toast.success('Tâche mise à jour.');
    } else {
      await taskService.create(payload);
      toast.success('Tâche créée avec succès.');
    }
    loadTasks();
  };

  const handleDelete = async () => {
    if (!deletingTask) return;
    try {
      await taskService.remove(deletingTask.id);
      toast.success('Tâche supprimée.');
      setDeletingTask(null);
      setDetailTaskId(null);
      loadTasks();
    } catch (err) {
      toast.error(err.message || 'Suppression impossible.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tâches</h1>
          <p className="mt-1 text-sm text-slate-500">
            Filtrez par statut ou priorité, recherchez et triez par date limite.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={projects.length === 0}
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Nouvelle tâche
        </button>
      </div>

      <div className="card p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher par titre ou description..."
          />
        </div>

        <select
          className="input"
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tous les projets</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        <select
          className="input"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tous les statuts</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            className="input flex-1"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Toutes priorités</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
            className="btn-secondary !px-3 whitespace-nowrap text-xs"
            title="Trier par date limite"
          >
            Éch. {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {loading ? (
        <Spinner label="Chargement des tâches..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="Aucune tâche trouvée"
          description="Modifiez vos filtres ou ajoutez une nouvelle tâche."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3">Tâche</th>
                  <th className="px-5 py-3">Projet</th>
                  <th className="px-5 py-3">Responsable</th>
                  <th className="px-5 py-3">Priorité</th>
                  <th className="px-5 py-3">Statut</th>
                  <th className="px-5 py-3">Date limite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <tr
                      key={task.id}
                      onClick={() => setDetailTaskId(task.id)}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">{task.title}</span>
                          {overdue && <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{task.project?.name}</td>
                      <td className="px-5 py-3.5">
                        {task.assignedTo ? (
                          <div className="flex items-center gap-2">
                            <Avatar user={task.assignedTo} size="sm" />
                            <span className="text-slate-700">{task.assignedTo.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Non affectée</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5"><PriorityBadge priority={task.priority} /></td>
                      <td className="px-5 py-3.5"><StatusBadge status={task.status} /></td>
                      <td className={`px-5 py-3.5 ${overdue ? 'font-medium text-rose-600' : 'text-slate-600'}`}>
                        {formatDate(task.dueDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>
              {pagination.total} tâche(s) · Page {pagination.page} sur {pagination.totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="btn-secondary !px-2.5 !py-1.5"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="btn-secondary !px-2.5 !py-1.5"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        task={editingTask}
        projects={projects}
        users={users}
      />

      <TaskDetailModal
        isOpen={Boolean(detailTaskId)}
        taskId={detailTaskId}
        onClose={() => setDetailTaskId(null)}
        onEdit={(task) => {
          setDetailTaskId(null);
          setEditingTask(task);
          setModalOpen(true);
        }}
        onDelete={(task) => setDeletingTask(task)}
        onStatusChange={() => loadTasks()}
      />

      <ConfirmModal
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDelete}
        title="Supprimer la tâche"
        message={`Voulez-vous vraiment supprimer la tâche « ${deletingTask?.title} » ?`}
      />
    </div>
  );
}
