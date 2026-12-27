import { useState } from 'react';
import { Calendar, MessageSquare, Plus, ArrowLeft, ArrowRight, AlertTriangle } from 'lucide-react';
import Avatar from './Avatar';
import { PriorityBadge } from './Badges';
import { STATUS_OPTIONS } from '../utils/constants';
import { formatDate, isTaskOverdue } from '../utils/formatters';

export default function KanbanBoard({ tasks, onMoveTask, onSelectTask, onCreateInColumn }) {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  const handleDragStart = (e, taskId) => {
    setDraggingId(taskId);
    e.dataTransfer.setData('text/plain', String(taskId));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    const rawId = e.dataTransfer.getData('text/plain');
    const taskId = Number(rawId || draggingId);
    setDraggingId(null);
    setDragOverStatus(null);
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.status !== targetStatus) {
      onMoveTask(taskId, targetStatus);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {STATUS_OPTIONS.map((column, colIndex) => {
        const columnTasks = tasks.filter((t) => t.status === column.value);
        const isOver = dragOverStatus === column.value;

        return (
          <div
            key={column.value}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverStatus(column.value);
            }}
            onDragLeave={() => setDragOverStatus(null)}
            onDrop={(e) => handleDrop(e, column.value)}
            className={`flex flex-col rounded-2xl border p-3.5 transition-colors min-h-[420px] ${
              isOver ? 'border-brand-400 bg-brand-50/50' : 'border-slate-200/80 bg-slate-100/70'
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
                <h3 className="text-sm font-semibold text-slate-800">{column.label}</h3>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600 border border-slate-200">
                  {columnTasks.length}
                </span>
              </div>
              {onCreateInColumn && (
                <button
                  type="button"
                  onClick={() => onCreateInColumn(column.value)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-brand-600"
                  title={`Ajouter une tâche (${column.label})`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex-1 space-y-3">
              {columnTasks.length === 0 ? (
                <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-400">
                  Déposez une tâche ici
                </div>
              ) : (
                columnTasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  const prevCol = STATUS_OPTIONS[colIndex - 1];
                  const nextCol = STATUS_OPTIONS[colIndex + 1];

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverStatus(null);
                      }}
                      className={`group cursor-grab rounded-xl border bg-white p-4 shadow-card transition hover:border-brand-300 active:cursor-grabbing ${
                        draggingId === task.id ? 'opacity-50 scale-[0.98]' : 'border-slate-200/90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <PriorityBadge priority={task.priority} />
                        {overdue && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                            <AlertTriangle className="h-3 w-3" /> Retard
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className="mt-2.5 block w-full text-left"
                      >
                        <h4 className="text-sm font-semibold text-slate-900 group-hover:text-brand-700 line-clamp-2">
                          {task.title}
                        </h4>
                        {task.project?.name && (
                          <p className="mt-1 text-xs text-slate-500 truncate">{task.project.name}</p>
                        )}
                      </button>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                        <div className="flex items-center gap-2">
                          {task.assignedTo ? (
                            <Avatar user={task.assignedTo} size="sm" />
                          ) : (
                            <span className="h-7 w-7 rounded-full border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400 flex items-center justify-center">
                              ?
                            </span>
                          )}
                          <span className={`inline-flex items-center gap-1 text-xs ${overdue ? 'text-rose-600 font-medium' : 'text-slate-500'}`}>
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(task.dueDate)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          {task._count?.comments > 0 && (
                            <span className="mr-1 inline-flex items-center gap-1 text-xs text-slate-400">
                              <MessageSquare className="h-3.5 w-3.5" />
                              {task._count.comments}
                            </span>
                          )}
                          {prevCol && (
                            <button
                              type="button"
                              onClick={() => onMoveTask(task.id, prevCol.value)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              title={`Déplacer vers ${prevCol.label}`}
                              aria-label={`Déplacer vers ${prevCol.label}`}
                            >
                              <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {nextCol && (
                            <button
                              type="button"
                              onClick={() => onMoveTask(task.id, nextCol.value)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              title={`Déplacer vers ${nextCol.label}`}
                              aria-label={`Déplacer vers ${nextCol.label}`}
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
