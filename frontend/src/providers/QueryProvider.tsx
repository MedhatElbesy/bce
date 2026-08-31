import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/types/api';

/**
 * SaaS-appropriate defaults (Module 61 Phase 14). No endpoint in this
 * backend paginates or streams (docs/frontend/Frontend_API_Contract_Map.md
 * "Global Notes") and there is no websocket/SSE, so aggressive background
 * refetching buys nothing — staleTime keeps reads reasonably fresh without
 * refetching on every window focus.
 */
function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          // Never retry auth/authorization/not-found failures — retrying a
          // 401/403/404 just re-runs the same rejected request.
          if (error instanceof ApiError && (error.isUnauthorized || error.isForbidden || error.isNotFound)) {
            return false;
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
