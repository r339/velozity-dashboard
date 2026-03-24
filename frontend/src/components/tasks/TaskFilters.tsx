import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { TaskStatus, TaskPriority } from '../../types';

const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'OVERDUE'];
const PRIORITIES: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export function TaskFilters() {
  const [params, setParams] = useSearchParams();

  const set = (key: string, value: string) => {
    setParams(prev => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  };

  const clear = () => setParams({});

  const hasFilters =
    params.has('status') || params.has('priority') || params.has('dueDateFrom') || params.has('dueDateTo');

  return (
    <div className="flex flex-wrap items-end gap-3 bg-white p-4 rounded-xl border border-gray-200">
      {/* Status */}
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
        <select
          value={params.get('status') ?? ''}
          onChange={e => set('status', e.target.value)}
          className="block w-36 rounded-lg border border-gray-300 bg-white py-1.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All</option>
          {STATUSES.map(s => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {/* Priority */}
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Priority</label>
        <select
          value={params.get('priority') ?? ''}
          onChange={e => set('priority', e.target.value)}
          className="block w-32 rounded-lg border border-gray-300 bg-white py-1.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All</option>
          {PRIORITIES.map(p => (
            <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
          ))}
        </select>
      </div>

      {/* Due date range */}
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Due from</label>
        <input
          type="date"
          value={params.get('dueDateFrom') ?? ''}
          onChange={e => set('dueDateFrom', e.target.value)}
          className="block rounded-lg border border-gray-300 py-1.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Due to</label>
        <input
          type="date"
          value={params.get('dueDateTo') ?? ''}
          onChange={e => set('dueDateTo', e.target.value)}
          className="block rounded-lg border border-gray-300 py-1.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {hasFilters && (
        <button
          onClick={clear}
          className="text-sm text-red-500 hover:text-red-700 underline self-end pb-1.5"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
