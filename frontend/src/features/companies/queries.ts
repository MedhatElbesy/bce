import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { companiesApi, companyMembersApi, type CreateCompanyPayload, type UpdateCompanyPayload } from '@/api/companies';
import type { CompanyRole } from '@/types/companies';

// Query keys scoped by companyId throughout — no key is ever shared across
// two different companies, so switching Company workspaces can never read
// another Company's cached data (this module's Phase 8).
const keys = {
  company: (companyId: string) => ['companies', companyId] as const,
  dashboard: (companyId: string) => ['companies', companyId, 'dashboard'] as const,
  members: (companyId: string) => ['companies', companyId, 'members'] as const,
};
const NAVIGATION_CONTEXT_KEY = ['navigation', 'context'] as const;

export function useCompanyQuery(companyId: string) {
  return useQuery({
    queryKey: keys.company(companyId),
    queryFn: () => companiesApi.get(companyId),
  });
}

export function useCompanyDashboardQuery(companyId: string) {
  return useQuery({
    queryKey: keys.dashboard(companyId),
    queryFn: () => companiesApi.getDashboard(companyId),
  });
}

export function useCompanyMembersQuery(companyId: string) {
  return useQuery({
    queryKey: keys.members(companyId),
    queryFn: () => companyMembersApi.list(companyId),
  });
}

export function useCreateCompanyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCompanyPayload) => companiesApi.create(payload),
    onSuccess: () => {
      // A new Company changes the switcher's list — the workspace selector
      // reads this key, never a duplicate frontend-owned company list
      // (Phase 2).
      void queryClient.invalidateQueries({ queryKey: NAVIGATION_CONTEXT_KEY });
    },
  });
}

export function useUpdateCompanyMutation(companyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateCompanyPayload) => companiesApi.update(companyId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(keys.company(companyId), updated);
      // Name changes must also propagate to the switcher/sidebar label,
      // which is sourced from the navigation context, not this query.
      void queryClient.invalidateQueries({ queryKey: NAVIGATION_CONTEXT_KEY });
    },
  });
}

export function useArchiveCompanyMutation(companyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => companiesApi.archive(companyId),
    onSuccess: (updated) => {
      queryClient.setQueryData(keys.company(companyId), updated);
      void queryClient.invalidateQueries({ queryKey: keys.dashboard(companyId) });
    },
  });
}

export function useLeaveCompanyMutation(companyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => companiesApi.leave(companyId),
    onSuccess: () => {
      // The company disappears from "my companies" once membership is
      // removed — the switcher must stop offering it immediately.
      void queryClient.invalidateQueries({ queryKey: NAVIGATION_CONTEXT_KEY });
    },
  });
}

export function useInviteMemberMutation(companyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, role }: { email: string; role: CompanyRole }) =>
      companyMembersApi.invite(companyId, { email, role }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.members(companyId) });
    },
  });
}

export function useUpdateMemberRoleMutation(companyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: CompanyRole }) =>
      companyMembersApi.updateRole(companyId, userId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.members(companyId) });
    },
  });
}

export function useRemoveMemberMutation(companyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => companyMembersApi.remove(companyId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.members(companyId) });
    },
  });
}
