import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CompanyDashboardPage } from './CompanyDashboardPage';
import { ApiError } from '@/types/api';
import type { CompanyDashboardResponse, CompanyResponse } from '@/types/companies';

const useCompanyQueryMock = vi.fn();
const useCompanyDashboardQueryMock = vi.fn();
const useUpdateCompanyMutationMock = vi.fn();
const useArchiveCompanyMutationMock = vi.fn();
const useLeaveCompanyMutationMock = vi.fn();

vi.mock('../queries', () => ({
  useCompanyQuery: (...args: unknown[]) => useCompanyQueryMock(...args),
  useCompanyDashboardQuery: (...args: unknown[]) => useCompanyDashboardQueryMock(...args),
  useUpdateCompanyMutation: (...args: unknown[]) => useUpdateCompanyMutationMock(...args),
  useArchiveCompanyMutation: (...args: unknown[]) => useArchiveCompanyMutationMock(...args),
  useLeaveCompanyMutation: (...args: unknown[]) => useLeaveCompanyMutationMock(...args),
}));

const company: CompanyResponse = {
  id: 'c1',
  name: 'Acme',
  description: 'A test company',
  status: 'active',
  createdBy: 'u1',
};

const dashboard: CompanyDashboardResponse = {
  company: { id: 'c1', name: 'Acme', status: 'active' },
  membership: { activeCount: 3, invitedCount: 1 },
  businesses: { total: 2, active: 2, archived: 0 },
  projects: { total: 5, draft: 1, active: 3, archived: 1 },
  requirements: { total: 10, draft: 2, inProgress: 4, completed: 3, archived: 1 },
};

function renderPage(canManage = true) {
  return render(
    <MemoryRouter>
      <CompanyDashboardPage companyId="c1" canManage={canManage} />
    </MemoryRouter>,
  );
}

const idleMutation = { mutateAsync: vi.fn() };

describe('CompanyDashboardPage (GET /companies/:companyId + GET /dashboard/company/:companyId)', () => {
  beforeEach(() => {
    useUpdateCompanyMutationMock.mockReturnValue(idleMutation);
    useArchiveCompanyMutationMock.mockReturnValue(idleMutation);
    useLeaveCompanyMutationMock.mockReturnValue(idleMutation);
  });

  it('renders loading state while either query is in flight', () => {
    useCompanyQueryMock.mockReturnValue({ isLoading: true, error: null, data: undefined });
    useCompanyDashboardQueryMock.mockReturnValue({ isLoading: true, error: null, data: undefined });
    renderPage();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders company name, description, and dashboard stats on success', () => {
    useCompanyQueryMock.mockReturnValue({ isLoading: false, error: null, data: company });
    useCompanyDashboardQueryMock.mockReturnValue({ isLoading: false, error: null, data: dashboard });
    renderPage();
    expect(screen.getByRole('heading', { name: 'Acme' })).toBeInTheDocument();
    expect(screen.getByText('A test company')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument(); // active member count
    expect(screen.getByText('2')).toBeInTheDocument(); // business total
  });

  it('shows the Edit / Archive actions only when canManage is true', () => {
    useCompanyQueryMock.mockReturnValue({ isLoading: false, error: null, data: company });
    useCompanyDashboardQueryMock.mockReturnValue({ isLoading: false, error: null, data: dashboard });
    renderPage(false);
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /archive company/i })).not.toBeInTheDocument();
    // Leave remains available to any member.
    expect(screen.getByRole('button', { name: /leave company/i })).toBeInTheDocument();
  });

  it('renders ForbiddenState on a 403 from either query', () => {
    useCompanyQueryMock.mockReturnValue({ isLoading: false, error: new ApiError(403, undefined, 'nope'), data: undefined });
    useCompanyDashboardQueryMock.mockReturnValue({ isLoading: false, error: null, data: undefined });
    renderPage();
    expect(screen.getByText('403')).toBeInTheDocument();
  });

  it('renders NotFoundState on a 404 from either query', () => {
    useCompanyQueryMock.mockReturnValue({ isLoading: false, error: new ApiError(404, undefined, 'nope'), data: undefined });
    useCompanyDashboardQueryMock.mockReturnValue({ isLoading: false, error: null, data: undefined });
    renderPage();
    expect(screen.getByText('404')).toBeInTheDocument();
  });
});
