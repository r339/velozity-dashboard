import React, { useState, useEffect } from 'react';
import { Task, TaskStatus, TaskPriority, User } from '../../types';
import { tasksApi } from '../../api/tasks.api';
import { dashboardApi } from '../../api/dashboard.api';

interface TaskFormProps {
  projectId: string;
  task?: Task;
  onSuccess: (task: Task) => void;
  onCancel: () => void;
}

const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
const PRIORITIES: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export function TaskForm({ projectId, task, onSuccess, onCancel }: TaskFormProps) {
  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    assignedToId: task?.assignedTo?.id ?? '',
    status: task?.status ?? 'TODO' as TaskStatus,
    priority: task?.priority ?? 'MEDIUM' as TaskPriority,
    dueDate: task?.dueDate ? task.dueDate.split('T')[0] : '',
  });
  const [developers, setDevelopers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.users().then(({ data }) => {
      setDevelopers(data.data.filter(u => u.role === 'DEVELOPER'));
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      let result: Task;
      if (task) {
        const { data } = await tasksApi.update(task.id, {
          title: form.title,
          description: form.description,
          assignedToId: form.assignedToId || null,
          status: form.status,
          priority: form.priority,
          dueDate: form.dueDate || null,
        });
        result = data.data;
      } else {
        const { data } = await tasksApi.createInProject(projectId, {
          title: form.title,
          description: form.description,
          assignedToId: form.assignedToId || undefined,
          status: form.status,
          priority: form.priority,
          dueDate: form.dueDate || undefined,
        });
        result = data.data;
      }
      onSuccess(result);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: { message?: string } } } };
      setError(axiosErr?.response?.data?.error?.message ?? 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const field = (key: keyof typeof form, value: string) =>
    setForm(prev => ({ ...prev, [key]: value }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
        <input
          type="text"
          required
          value={form.title}
          onChange={e => field('title', e.target.value)}
          className="block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Task title"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          value={form.description}
          onChange={e => field('description', e.target.value)}
          rows={3}
          className="block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Optional description"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={form.status}
            onChange={e => field('status', e.target.value)}
            className="block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
          <select
            value={form.priority}
            onChange={e => field('priority', e.target.value)}
            className="block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Assign to</label>
          <select
            value={form.assignedToId}
            onChange={e => field('assignedToId', e.target.value)}
            className="block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Unassigned</option>
            {developers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Due date</label>
          <input
            type="date"
            value={form.dueDate}
            onChange={e => field('dueDate', e.target.value)}
            className="block w-full rounded-lg border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isLoading ? 'Saving...' : task ? 'Update Task' : 'Create Task'}
        </button>
      </div>
    </form>
  );
}
