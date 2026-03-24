import React, { useState } from 'react';
import { format } from 'date-fns';
import { Task, TaskStatus } from '../../types';
import { StatusBadge, PriorityBadge } from '../common/Badge';
import { tasksApi } from '../../api/tasks.api';
import { useAuth } from '../../contexts/AuthContext';

interface TaskCardProps {
  task: Task;
  onUpdated: (task: Task) => void;
}

const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

export function TaskCard({ task, onUpdated }: TaskCardProps) {
  const { user } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const canUpdateStatus =
    user?.role === 'DEVELOPER'
      ? task.assignedTo?.id === user.id
      : true;

  const handleStatusChange = async (status: TaskStatus) => {
    if (!canUpdateStatus) return;
    setIsUpdating(true);
    try {
      const { data } = await tasksApi.update(task.id, { status });
      onUpdated(data.data);
    } finally {
      setIsUpdating(false);
    }
  };

  const isOverdue = task.isOverdue || task.status === 'OVERDUE';

  return (
    <div
      className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-shadow ${
        isOverdue ? 'border-red-200' : 'border-gray-200'
      }`}
    >
      {isOverdue && (
        <div className="bg-red-50 text-red-600 text-xs font-medium px-4 py-1.5 rounded-t-xl border-b border-red-100">
          ⚠ Overdue
        </div>
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <button
            onClick={() => setIsExpanded(e => !e)}
            className="text-sm font-semibold text-gray-900 text-left hover:text-blue-600"
          >
            {task.title}
          </button>
          <PriorityBadge priority={task.priority} />
        </div>

        {isExpanded && task.description && (
          <p className="mt-2 text-sm text-gray-500">{task.description}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={task.status} />

          {task.assignedTo && (
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
              {task.assignedTo.name}
            </span>
          )}

          {task.dueDate && (
            <span className={`text-xs ${isOverdue ? 'text-red-500' : 'text-gray-400'}`}>
              Due {format(new Date(task.dueDate), 'MMM d, yyyy')}
            </span>
          )}
        </div>

        {/* Status change (allowed for Developer on their tasks, and PM/Admin on all) */}
        {canUpdateStatus && task.status !== 'DONE' && (
          <div className="mt-3">
            <select
              value={task.status}
              onChange={e => handleStatusChange(e.target.value as TaskStatus)}
              disabled={isUpdating}
              className="block w-full text-xs rounded-lg border border-gray-200 bg-gray-50 py-1.5 px-2 focus:outline-none focus:ring-1 focus:ring-blue-400 disabled:opacity-50"
            >
              {STATUSES.map(s => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
