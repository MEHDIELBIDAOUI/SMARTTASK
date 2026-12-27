import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Plus, UserPlus, UserMinus, Kanban, ListTodo, Pencil, Trash2 } from 'lucide-react';
import Spinner from '../components/Spinner';
import Avatar from '../components/Avatar';
import { PriorityBadge, ProjectStatusBadge, RoleBadge, StatusBadge } from '../components/Badges';
import KanbanBoard from '../components/KanbanBoard';
import ProjectModal from '../components/ProjectModal';
import TaskModal from '../components/TaskModal';
import TaskDetailModal from '../components/TaskDetailModal';
import ConfirmModal from '../components/ConfirmModal';
import { projectService, taskService, userService } from '../services';
import { formatDate, formatRelativeTime, isTaskOverdue } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban');
  const [selectedUserId, setSelectedUserId] = useState('');

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultTaskStatus, setDefaultTaskStatus] = useState('TODO');
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);
  const [deletingTask, setDeletingTask] = useState(null);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.get(id);
      setProject(data.project);
    } catch (err) {
      toast.error(err.message || 'Projet introuvable.');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    loadProject();
    userService.list().then((d) => setUsers(d.users)).catch(() => {});
  }, [loadProject]);

  if (loading || !project) return <Spinner label="Chargement du projet..." />;

  const canManage = user?.role === 'ADMIN' || project.managerId === user?.id;
  const availableToAdd = users.filter((u) => !project.members.some((m) => m.id === u.id));

  const handleUpdateProject = async (payload) => {
    await projectService.update(project.id, payload);
    toast.success('Projet mis à jour.');
    loadProject();
  };

  const handleDeleteProject = async () => {
    await projectService.remove(project.id);
    toast.success('Projet supprimé.');
    navigate('/projects');
  };

  const handleAddMember = async () => {
    if (!selectedUserId) return;
    try {
      await projectService.addMember(project.id, Number(selectedUserId));
      setSelectedUserId('');
      toast.success('Membre ajouté au projet.');
      loadProject();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await projectService.removeMember(project.id, memberId);
      toast.success('Membre retiré.');
      loadProject();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMoveTask = async (taskId, newStatus) => {
    const previousTasks = project.tasks;
    setProject((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
    }));
    try {
      await taskService.updateStatus(taskId, newStatus);
      toast.success('Statut de la tâche mis à jour.');
      loadProject();
    } catch (err) {
      setProject((prev) => ({ ...prev, tasks: previousTasks }));
      toast.error(err.message || 'Déplacement impossible.');
    }
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await taskService.update(editingTask.id, payload);
      toast.success('Tâche mise à jour.');
    } else {
      await taskService.create({ ...payload, projectId: project.id });
      toast.success('Tâche créée.');
    }
    loadProject();
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    try {
      await taskService.remove(deletingTask.id);
      toast.success('Tâche supprimée.');
      setDeletingTask(null);
      setDetailTaskId(null);
      loadProject();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800 mb-3">
          <ArrowLeft className="h-4 w-4" /> Retour aux projets
        </Link>

        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <ProjectStatusBadge status={project.status} />
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDate(project.startDate)} → {formatDate(project.endDate)}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {project.description || 'Aucune description renseignée.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canManage && (
                <>
                  <button type="button" className="btn-secondary" onClick={() => setProjectModalOpen(true)}>
                    <Pencil className="h-4 w-4" /> Modifier
                  </button>
                  <button
                    type="button"
                    className="btn-ghost !text-rose-600 hover:!bg-rose-50"
                    onClick={() => setConfirmDeleteProject(true)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setEditingTask(null);
                  setDefaultTaskStatus('TODO');
                  setTaskModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" /> Nouvelle tâche
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-5">
            <div>
              <p className="text-xs text-slate-500">Responsable</p>
              <div className="mt-1.5 flex items-center gap-2">
                <Avatar user={project.manager} size="sm" />
                <span className="text-sm font-medium text-slate-800 truncate">{project.manager?.name}</span>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total tâches</p>
              <p className="mt-1.5 text-lg font-bold text-slate-900">{project.stats.totalTasks}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">En cours</p>
              <p className="mt-1.5 text-lg font-bold text-amber-600">{project.stats.inProgressTasks}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Terminées</p>
              <p className="mt-1.5 text-lg font-bold text-emerald-600">{project.stats.doneTasks}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Progression</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-lg font-bold text-brand-600">{project.stats.progress}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-brand-600" style={{ width: `${project.stats.progress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              viewMode === 'kanban' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Kanban className="h-3.5 w-3.5" /> Kanban
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              viewMode === 'list' ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ListTodo className="h-3.5 w-3.5" /> Liste
          </button>
        </div>
      </div>

      {viewMode === 'kanban' ? (
        <KanbanBoard
          tasks={project.tasks}
          onMoveTask={handleMoveTask}
          onSelectTask={(t) => setDetailTaskId(t.id)}
          onCreateInColumn={(status) => {
            setEditingTask(null);
            setDefaultTaskStatus(status);
            setTaskModalOpen(true);
          }}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Tâche</th>
                <th className="px-5 py-3">Responsable</th>
                <th className="px-5 py-3">Priorité</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3">Date limite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {project.tasks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Aucune tâche dans ce projet.
                  </td>
                </tr>
              ) : (
                project.tasks.map((task) => (
                  <tr
                    key={task.id}
                    onClick={() => setDetailTaskId(task.id)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-900">{task.title}</td>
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
                    <td className={`px-5 py-3.5 ${isTaskOverdue(task) ? 'text-rose-600 font-medium' : 'text-slate-600'}`}>
                      {formatDate(task.dueDate)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Membres de l’équipe ({project.members.length})</h2>
          {canManage && availableToAdd.length > 0 && (
            <div className="flex gap-2 mb-4">
              <select
                className="input flex-1"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">Ajouter un membre...</option>
                {availableToAdd.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} — {u.email}</option>
                ))}
              </select>
              <button type="button" className="btn-primary shrink-0" onClick={handleAddMember} disabled={!selectedUserId}>
                <UserPlus className="h-4 w-4" /> Ajouter
              </button>
            </div>
          )}

          <div className="divide-y divide-slate-100">
            {project.members.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar user={m} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{m.name}</p>
                    <p className="truncate text-xs text-slate-500">{m.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <RoleBadge role={m.role} />
                  {canManage && m.id !== project.managerId && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Retirer du projet"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Activités du projet</h2>
          {project.activityLogs?.length === 0 ? (
            <p className="text-sm text-slate-400">Aucune activité enregistrée.</p>
          ) : (
            <div className="space-y-3.5 max-h-72 overflow-y-auto">
              {project.activityLogs.map((act) => (
                <div key={act.id} className="flex gap-3">
                  <Avatar user={act.user} size="sm" />
                  <div>
                    <p className="text-xs text-slate-700">{act.description}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{formatRelativeTime(act.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ProjectModal
        isOpen={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSubmit={handleUpdateProject}
        project={project}
        users={users}
      />

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleSaveTask}
        task={editingTask}
        projects={[project]}
        users={project.members}
        defaultProjectId={project.id}
        defaultStatus={defaultTaskStatus}
      />

      <TaskDetailModal
        isOpen={Boolean(detailTaskId)}
        taskId={detailTaskId}
        onClose={() => setDetailTaskId(null)}
        onEdit={(task) => {
          setDetailTaskId(null);
          setEditingTask(task);
          setTaskModalOpen(true);
        }}
        onDelete={(task) => setDeletingTask(task)}
        onStatusChange={() => loadProject()}
      />

      <ConfirmModal
        isOpen={confirmDeleteProject}
        onClose={() => setConfirmDeleteProject(false)}
        onConfirm={handleDeleteProject}
        title="Supprimer le projet"
        message={`Voulez-vous vraiment supprimer « ${project.name} » ? Toutes les tâches associées seront supprimées.`}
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
