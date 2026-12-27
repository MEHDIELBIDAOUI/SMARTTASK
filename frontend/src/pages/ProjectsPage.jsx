import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, FolderKanban, Calendar, Users, ArrowRight, Pencil, Trash2 } from 'lucide-react';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Avatar from '../components/Avatar';
import { ProjectStatusBadge } from '../components/Badges';
import ProjectModal from '../components/ProjectModal';
import ConfirmModal from '../components/ConfirmModal';
import { projectService, userService } from '../services';
import { PROJECT_STATUS_OPTIONS } from '../utils/constants';
import { formatDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';

export default function ProjectsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingProject, setDeletingProject] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const canCreate = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const data = await projectService.list({
        search: debouncedSearch,
        status: statusFilter,
      });
      setProjects(data.projects);
    } catch (err) {
      toast.error(err.message || 'Impossible de charger les projets.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (canCreate) {
      userService.list().then((d) => setUsers(d.users)).catch(() => {});
    }
  }, [canCreate]);

  const handleSave = async (payload) => {
    if (editingProject) {
      await projectService.update(editingProject.id, payload);
      toast.success('Projet mis à jour.');
    } else {
      await projectService.create(payload);
      toast.success('Projet créé avec succès.');
    }
    loadProjects();
  };

  const handleDelete = async () => {
    if (!deletingProject) return;
    setDeleteLoading(true);
    try {
      await projectService.remove(deletingProject.id);
      toast.success('Projet supprimé.');
      setDeletingProject(null);
      loadProjects();
    } catch (err) {
      toast.error(err.message || 'Suppression impossible.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projets</h1>
          <p className="mt-1 text-sm text-slate-500">
            Organisez vos équipes, vos échéances et le suivi global de chaque projet.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Nouveau projet
          </button>
        )}
      </div>

      <div className="card p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un projet..."
          />
        </div>
        <select
          className="input sm:w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          {PROJECT_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Chargement des projets..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Aucun projet trouvé"
          description={
            canCreate
              ? 'Créez votre premier projet pour commencer à organiser vos tâches.'
              : 'Vous n’êtes affecté à aucun projet pour le moment.'
          }
          action={
            canCreate && (
              <button type="button" className="btn-primary" onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" /> Créer un projet
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const canManage = user?.role === 'ADMIN' || project.managerId === user?.id;
            return (
              <div key={project.id} className="card flex flex-col p-5 hover:border-brand-200 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <ProjectStatusBadge status={project.status} />
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(project);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Modifier"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProject(project)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <Link to={`/projects/${project.id}`} className="mt-3 block group">
                  <h2 className="text-base font-semibold text-slate-900 group-hover:text-brand-700 line-clamp-1">
                    {project.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 line-clamp-2 min-h-[40px]">
                    {project.description || 'Aucune description renseignée.'}
                  </p>
                </Link>

                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Avancement</span>
                    <span className="font-semibold text-slate-800">{project.stats.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all"
                      style={{ width: `${project.stats.progress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                    <span>{project.stats.doneTasks}/{project.stats.totalTasks} tâches terminées</span>
                    {project.stats.overdueTasks > 0 && (
                      <span className="font-medium text-rose-600">{project.stats.overdueTasks} en retard</span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {project.members.slice(0, 3).map((m) => (
                        <Avatar key={m.id} user={m} size="sm" className="ring-2 ring-white" />
                      ))}
                      {project.members.length > 3 && (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 ring-2 ring-white">
                          +{project.members.length - 3}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Users className="h-3.5 w-3.5" /> {project.members.length}
                    </span>
                  </div>

                  <Link
                    to={`/projects/${project.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Ouvrir <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {(project.startDate || project.endDate) && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Calendar className="h-3 w-3" />
                    {formatDate(project.startDate)} → {formatDate(project.endDate)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ProjectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        project={editingProject}
        users={users}
      />

      <ConfirmModal
        isOpen={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Supprimer le projet"
        message={`Voulez-vous vraiment supprimer le projet « ${deletingProject?.name} » ainsi que toutes ses tâches et commentaires ? Cette action est irréversible.`}
      />
    </div>
  );
}
