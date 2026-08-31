import { apiClient } from './client';
import type { AuthResponse, LoginPayload, PublicUser, RegisterPayload } from '@/types/auth';

// backend/src/auth/auth.controller.ts — exact paths, no /api/v1 prefix.
export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<AuthResponse>('/auth/register', payload, { skipAuth: true }),

  login: (payload: LoginPayload) => apiClient.post<AuthResponse>('/auth/login', payload, { skipAuth: true }),

  logout: (refreshToken: string) =>
    apiClient.post<{ message: string }>('/auth/logout', { refreshToken }, { skipAuth: true }),

  me: () => apiClient.get<PublicUser>('/auth/me'),
};
