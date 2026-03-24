import { api } from './axios';
import { Task, TaskFilters, ActivityLog } from '../types';

function buildParams(filters: TaskFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.status) params.status = filters.status;
  if (filters.priority) params.priority = filters.priority;
  if (filters.dueDateFrom) params.dueDateFrom = filters.dueDateFrom;
  if (filters.dueDateTo) params.dueDateTo = filters.dueDateTo;
  if (filters.projectId) params.projectId = filters.projectId;
  return params;
}

export const tasksApi = {
  list: (filters: TaskFilters = {}) =>
    api.get<{ success: true; data: Task[] }>('/tasks', { params: buildParams(filters) }),

  get: (id: string) =>
    api.get<{ success: true; data: Task }>(`/tasks/${id}`),

  createInProject: (
    projectId: string,
    data: {
      title: string;
      description?: string;
      assignedToId?: string;
      status?: string;
      priority?: string;
      dueDate?: string;
    }
  ) => api.post<{ success: true; data: Task }>(`/projects/${projectId}/tasks`, data),

  update: (
    id: string,
    data: Partial<{
      title: string;
      description: string;
      status: string;
      priority: string;
      assignedToId: string | null;
      dueDate: string | null;
    }>
  ) => api.patch<{ success: true; data: Task }>(`/tasks/${id}`, data),

  delete: (id: string) =>
    api.delete(`/tasks/${id}`),

  getActivity: (id: string) =>
    api.get<{ success: true; data: ActivityLog[] }>(`/tasks/${id}/activity`),
};
