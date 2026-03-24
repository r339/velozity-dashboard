import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Task, TaskFilters } from '../../types';
import { tasksApi } from '../../api/tasks.api';
import { TaskCard } from '../../components/tasks/TaskCard';
import { TaskFilters as TaskFiltersComponent } from '../../components/tasks/TaskFilters';

export function TaskListPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [params] = useSearchParams();

  const buildFilters = useCallback((): TaskFilters => ({
    status: params.get('status') as TaskFilters['status'] ?? undefined,
    priority: params.get('priority') as TaskFilters['priority'] ?? undefined,
    dueDateFrom: params.get('dueDateFrom') ?? undefined,
    dueDateTo: params.get('dueDateTo') ?? undefined,
    projectId: params.get('projectId') ?? undefined,
  }), [params]);

  useEffect(() => {
    setIsLoading(true);
    tasksApi.list(buildFilters())
      .then(({ data }) => setTasks(data.data))
      .finally(() => setIsLoading(false));
  }, [buildFilters]);

  const handleTaskUpdated = (updated: Task) => {
    setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Tasks</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {tasks.length} task{tasks.length !== 1 ? 's' : ''} — filters sync to URL for easy sharing
        </p>
      </div>

      <TaskFiltersComponent />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse h-32 bg-gray-100 rounded-xl" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">✓</p>
          <p>No tasks match the current filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.map(task => (
            <TaskCard key={task.id} task={task} onUpdated={handleTaskUpdated} />
          ))}
        </div>
      )}
    </div>
  );
}
