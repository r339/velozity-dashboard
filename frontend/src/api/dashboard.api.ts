import { api } from './axios';
import {
  AdminDashboard,
  PMDashboard,
  DeveloperDashboard,
  ActivityFeedItem,
  Client,
  User,
} from '../types';

export const dashboardApi = {
  admin: () =>
    api.get<{ success: true; data: AdminDashboard }>('/dashboard/admin'),

  pm: () =>
    api.get<{ success: true; data: PMDashboard }>('/dashboard/pm'),

  developer: () =>
    api.get<{ success: true; data: DeveloperDashboard }>('/dashboard/developer'),

  activityFeed: (params?: { since?: string; limit?: number }) =>
    api.get<{ success: true; data: ActivityFeedItem[] }>('/dashboard/activity', { params }),

  clients: () =>
    api.get<{ success: true; data: Client[] }>('/dashboard/clients'),

  users: () =>
    api.get<{ success: true; data: User[] }>('/dashboard/users'),
};
