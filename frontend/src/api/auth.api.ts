import { api } from './axios';
import { User } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthData {
  accessToken: string;
  user: User;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    api.post<{ success: true; data: AuthData }>('/auth/login', payload),

  refresh: () =>
    api.post<{ success: true; data: AuthData }>('/auth/refresh'),

  logout: () =>
    api.post('/auth/logout'),

  me: () =>
    api.get<{ success: true; data: User }>('/auth/me'),
};
