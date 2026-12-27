import { useEffect } from 'react';
import { Bell, CheckCheck, Check, Trash2 } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/Spinner';
import { useNotifications } from '../context/NotificationContext';
import { NOTIFICATION_LABELS } from '../utils/constants';
import { formatRelativeTime } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, fetchNotifications, markAsRead, markAllAsRead, removeNotification } =
    useNotifications();
  const toast = useToast();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAll = async () => {
    await markAllAsRead();
    toast.success('Toutes les notifications ont été marquées comme lues.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            Affectations, changements de statut, commentaires et alertes d’échéance.
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn-secondary" onClick={handleMarkAll}>
            <CheckCheck className="h-4 w-4" /> Tout marquer comme lu ({unreadCount})
          </button>
        )}
      </div>

      {loading && notifications.length === 0 ? (
        <Spinner label="Chargement des notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Vous êtes à jour"
          description="Aucune notification reçue pour le moment."
        />
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden">
          {notifications.map((n) => {
            const meta = NOTIFICATION_LABELS[n.type] || { label: n.type, color: 'bg-slate-100 text-slate-700' };
            return (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-4 px-5 py-4 transition-colors ${
                  n.isRead ? 'bg-white' : 'bg-brand-50/40'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${meta.color}`}>{meta.label}</span>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                    <span className="text-xs text-slate-400">{formatRelativeTime(n.createdAt)}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{n.title}</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markAsRead(n.id)}
                      className="rounded-lg p-2 text-brand-600 hover:bg-brand-100"
                      title="Marquer comme lu"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeNotification(n.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
