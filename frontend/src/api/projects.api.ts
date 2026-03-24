import { api } from './axios';
import { Project } from '../types';

export const projectsApi = {
  list: () =>
    api.get<{ success: true; data: Project[] }>('/projects'),

  get: (id: string) =>
    api.get<{ success: true; data: Project }>(`/projects/${id}`),

  create: (data: { title: string; description?: string; clientId: string }) =>
    api.post<{ success: true; data: Project }>('/projects', data),

  update: (id: string, data: { title?: string; description?: string }) =>
    api.patch<{ success: true; data: Project }>(`/projects/${id}`, data),

  delete: (id: string) =>
    api.delete(`/projects/${id}`),
};
