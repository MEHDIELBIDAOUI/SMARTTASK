import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import Spinner from '../components/Spinner';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';
import TaskDetailModal from '../components/TaskDetailModal';
import ConfirmModal from '../components/ConfirmModal';
import { projectService, taskService, userService } from '../services';
import { PRIORITY_OPTIONS } from '../utils/constants';
import { useToast } from '../context/ToastContext';

export default function KanbanPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [projectFilter, setProjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('TODO');
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await taskService.list({
        projectId: projectFilter,
        priority: priorityFilter,
        limit: 200,
        sortBy: 'position',
        sortOrder: 'asc',
      });
      setTasks(data.tasks);
    } catch (err) {
      toast.error(err.message || 'Impossible de charger le tableau Kanban.');
    } finally {
      setLoading(false);
    }
  }, [projectFilter, priorityFilter, toast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    projectService.list().then((d) => setProjects(d.projects)).catch(() => {});
    userService.list().then((d) => setUsers(d.users)).catch(() => {});
  }, []);

  const handleMoveTask = async (taskId, targetStatus) => {
    const previous = tasks;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: targetStatus } : t)));
    try {
      await taskService.updateStatus(taskId, targetStatus, 0);
      toast.success('Statut mis à jour.');
    } catch (err) {
      setTasks(previous);
      toast.error(err.message || 'Impossible de déplacer la tâche.');
    }
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await taskService.update(editingTask.id, payload);
      toast.success('Tâche mise à jour.');
    } else {
      await taskService.create(payload);
      toast.success('Tâche créée.');
    }
    loadTasks();
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    try {
      await taskService.remove(deletingTask.id);
      toast.success('Tâche supprimée.');
      setDeletingTask(null);
      setDetailTaskId(null);
      loadTasks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tableau Kanban</h1>
          <p className="mt-1 text-sm text-slate-500">
            Glissez-déposez les cartes entre À faire, En cours et Terminé pour mettre à jour leur statut.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="input sm:w-52"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="">Tous les projets</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <select
            className="input sm:w-40"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">Toutes priorités</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>

          <button
            type="button"
            className="btn-primary"
            disabled={projects.length === 0}
            onClick={() => {
              setEditingTask(null);
              setDefaultStatus('TODO');
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Ajouter
          </button>
        </div>
      </div>

      {loading ? (
        <Spinner label="Chargement du tableau Kanban..." />
      ) : (
        <KanbanBoard
          tasks={tasks}
          onMoveTask={handleMoveTask}
          onSelectTask={(task) => setDetailTaskId(task.id)}
          onCreateInColumn={(status) => {
            if (projects.length === 0) return;
            setEditingTask(null);
            setDefaultStatus(status);
            setModalOpen(true);
          }}
        />
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTask}
        task={editingTask}
        projects={projects}
        users={users}
        defaultProjectId={projectFilter || ''}
        defaultStatus={defaultStatus}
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
        onStatusChange={(taskId, status) =>
          setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)))
        }
      />

      <ConfirmModal
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDeleteTask}
        title="Supprimer la tâche"
        message={`Voulez-vous vraiment supprimer la tâche « ${deletingTask?.title} » ?`}
      />
    </div>
  );
}
