import { apiClient } from './client';
import type { NavigationContextResponse } from '@/types/navigation';

// backend/src/dashboard/dashboard.controller.ts — GET /dashboard/context.
export const navigationApi = {
  getContext: () => apiClient.get<NavigationContextResponse>('/dashboard/context'),
};
