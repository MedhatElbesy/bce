import { apiClient } from './client';
import type {
  CompanyDashboardResponse,
  CompanyMemberResponse,
  CompanyMembershipResponse,
  CompanyResponse,
  CompanyRole,
} from '@/types/companies';

export interface CreateCompanyPayload {
  name: string;
  description?: string;
  logo?: string;
}

export type UpdateCompanyPayload = Partial<CreateCompanyPayload>;

export interface InviteMemberPayload {
  email: string;
  role?: CompanyRole;
}

// backend/src/companies/companies.controller.ts — exact paths, no /api/v1 prefix.
// GET /companies (findMine) is intentionally not wrapped here: it would
// duplicate GET /dashboard/context, which already drives the workspace
// switcher (Module 61 Phase 8/9; this module's Phase 2 forbids a second
// Company source for the same purpose).
export const companiesApi = {
  create: (payload: CreateCompanyPayload) => apiClient.post<CompanyResponse>('/companies', payload),

  get: (companyId: string) => apiClient.get<CompanyResponse>(`/companies/${companyId}`),

  update: (companyId: string, payload: UpdateCompanyPayload) =>
    apiClient.patch<CompanyResponse>(`/companies/${companyId}`, payload),

  archive: (companyId: string) => apiClient.post<CompanyResponse>(`/companies/${companyId}/archive`),

  leave: (companyId: string) => apiClient.post<void>(`/companies/${companyId}/leave`),

  // backend/src/dashboard/dashboard.controller.ts — GET /dashboard/company/:companyId.
  getDashboard: (companyId: string) =>
    apiClient.get<CompanyDashboardResponse>(`/dashboard/company/${companyId}`),
};

// backend/src/company-memberships/company-memberships.controller.ts — exact paths.
// POST .../accept is intentionally not wrapped here: it activates a
// membership that is still `invited`, which GET /dashboard/context (and so
// WorkspaceProvider) never surfaces as an accessible company in the first
// place — there is no screen in this module's scope that a not-yet-active
// member could reach to call it from. See Module_62 doc, Deferred/Unresolved.
export const companyMembersApi = {
  list: (companyId: string) => apiClient.get<CompanyMemberResponse[]>(`/companies/${companyId}/members`),

  invite: (companyId: string, payload: InviteMemberPayload) =>
    apiClient.post<CompanyMembershipResponse>(`/companies/${companyId}/members/invite`, payload),

  updateRole: (companyId: string, userId: string, role: CompanyRole) =>
    apiClient.patch<CompanyMembershipResponse>(`/companies/${companyId}/members/${userId}/role`, { role }),

  remove: (companyId: string, userId: string) =>
    apiClient.delete<void>(`/companies/${companyId}/members/${userId}`),
};
