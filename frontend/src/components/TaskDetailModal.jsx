import { useCallback, useEffect, useState } from 'react';
import { Calendar, FolderKanban, MessageSquare, Pencil, Send, Trash2, AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Avatar from './Avatar';
import { PriorityBadge, RoleBadge, StatusBadge } from './Badges';
import { taskService } from '../services';
import { formatDate, formatRelativeTime, isTaskOverdue } from '../utils/formatters';
import { STATUS_OPTIONS } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function TaskDetailModal({ isOpen, taskId, onClose, onEdit, onDelete, onStatusChange }) {
  const { user } = useAuth();
  const toast = useToast();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTask = useCallback(async () => {
    if (!taskId || !isOpen) return;
    setLoading(true);
    try {
      const data = await taskService.get(taskId);
      setTask(data.task);
    } catch (err) {
      toast.error(err.message || 'Impossible de charger la tâche.');
      onClose();
    } finally {
      setLoading(false);
    }
  }, [taskId, isOpen, onClose, toast]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !task) return;
    setSubmitting(true);
    try {
      const data = await taskService.addComment(task.id, commentText.trim());
      setTask((prev) => ({ ...prev, comments: [...(prev.comments || []), data.comment] }));
      setCommentText('');
      toast.success('Commentaire ajouté.');
    } catch (err) {
      toast.error(err.message || 'Erreur lors de l’ajout du commentaire.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!task) return;
    try {
      await taskService.deleteComment(task.id, commentId);
      setTask((prev) => ({
        ...prev,
        comments: (prev.comments || []).filter((c) => c.id !== commentId),
      }));
      toast.success('Commentaire supprimé.');
    } catch (err) {
      toast.error(err.message || 'Impossible de supprimer le commentaire.');
    }
  };

  const handleQuickStatus = async (newStatus) => {
    if (!task || task.status === newStatus) return;
    try {
      await taskService.updateStatus(task.id, newStatus);
      setTask((prev) => ({ ...prev, status: newStatus }));
      onStatusChange?.(task.id, newStatus);
      toast.success('Statut mis à jour.');
    } catch (err) {
      toast.error(err.message || 'Impossible de modifier le statut.');
    }
  };

  const canDeleteTask =
    task && (user?.role === 'ADMIN' || task.project?.managerId === user?.id || task.createdById === user?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task ? task.title : 'Détails de la tâche'}
      subtitle={task?.project?.name ? `Projet : ${task.project.name}` : undefined}
      size="xl"
    >
      {loading || !task ? (
        <div className="py-10 text-center text-sm text-slate-500">Chargement des détails...</div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              {isTaskOverdue(task) && (
                <span className="badge bg-rose-100 text-rose-700">
                  <AlertTriangle className="h-3 w-3" /> En retard
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secondary !px-3 !py-1.5" onClick={() => onEdit?.(task)}>
                <Pencil className="h-3.5 w-3.5" /> Modifier
              </button>
              {canDeleteTask && (
                <button
                  type="button"
                  className="btn-ghost !px-3 !py-1.5 !text-rose-600 hover:!bg-rose-50"
                  onClick={() => onDelete?.(task)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Supprimer
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4 border border-slate-100">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Projet</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
                <FolderKanban className="h-4 w-4 text-slate-400" />
                {task.project?.name}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Responsable</p>
              <div className="mt-1 flex items-center gap-2">
                {task.assignedTo ? (
                  <>
                    <Avatar user={task.assignedTo} size="sm" />
                    <span className="text-sm font-medium text-slate-800">{task.assignedTo.name}</span>
                  </>
                ) : (
                  <span className="text-sm text-slate-400">Non affectée</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Date limite</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-800">
                <Calendar className="h-4 w-4 text-slate-400" />
                {formatDate(task.dueDate)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Créée le</p>
              <p className="mt-1 text-sm font-medium text-slate-800">{formatDate(task.createdAt)}</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Déplacer le statut</p>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleQuickStatus(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                    task.status === opt.value
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-1.5">Description</h3>
            <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">
              {task.description || 'Aucune description fournie pour cette tâche.'}
            </p>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-4">
              <MessageSquare className="h-4 w-4 text-slate-400" />
              Commentaires ({task.comments?.length || 0})
            </h3>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1 mb-4">
              {(task.comments || []).length === 0 ? (
                <p className="text-sm text-slate-400 italic">Aucun commentaire pour le moment.</p>
              ) : (
                task.comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <Avatar user={comment.user} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-slate-900">{comment.user?.name}</span>
                          {comment.user?.role && <RoleBadge role={comment.user.role} />}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">{formatRelativeTime(comment.createdAt)}</span>
                          {(user?.role === 'ADMIN' || user?.id === comment.userId) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              className="text-slate-400 hover:text-rose-600"
                              title="Supprimer le commentaire"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">{comment.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                className="input flex-1"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Ajouter un commentaire sur cette tâche..."
              />
              <button type="submit" className="btn-primary shrink-0" disabled={submitting || !commentText.trim()}>
                <Send className="h-4 w-4" />
                Envoyer
              </button>
            </form>
          </div>
        </div>
      )}
    </Modal>
  );
}
