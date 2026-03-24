import { api } from './axios';
import { Notification } from '../types';

export interface NotificationsData {
  notifications: Notification[];
  unreadCount: number;
}

export const notificationsApi = {
  list: () =>
    api.get<{ success: true; data: NotificationsData }>('/notifications'),

  markRead: (id: string) =>
    api.patch<{ success: true; data: { unreadCount: number } }>(`/notifications/${id}/read`),

  markAllRead: () =>
    api.patch<{ success: true; data: { unreadCount: number } }>('/notifications/read-all'),
};
