import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MembersPage } from './MembersPage';
import { ApiError } from '@/types/api';
import type { CompanyMemberResponse } from '@/types/companies';

const useCompanyMembersQueryMock = vi.fn();
const useInviteMemberMutationMock = vi.fn();
const useUpdateMemberRoleMutationMock = vi.fn();
const useRemoveMemberMutationMock = vi.fn();

vi.mock('../queries', () => ({
  useCompanyMembersQuery: (...args: unknown[]) => useCompanyMembersQueryMock(...args),
  useInviteMemberMutation: (...args: unknown[]) => useInviteMemberMutationMock(...args),
  useUpdateMemberRoleMutation: (...args: unknown[]) => useUpdateMemberRoleMutationMock(...args),
  useRemoveMemberMutation: (...args: unknown[]) => useRemoveMemberMutationMock(...args),
}));

const useAuthMock = vi.fn();
vi.mock('@/features/auth/useAuth', () => ({ useAuth: () => useAuthMock() }));

const members: CompanyMemberResponse[] = [
  {
    id: 'm1',
    companyId: 'c1',
    userId: 'u1',
    role: 'company_admin',
    status: 'active',
    joinedAt: '2026-01-01T00:00:00.000Z',
    user: { id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com' },
  },
  {
    id: 'm2',
    companyId: 'c1',
    userId: 'u2',
    role: 'ba_member',
    status: 'invited',
    user: { id: 'u2', name: 'Grace Hopper', email: 'grace@example.com' },
  },
];

const idleMutation = { mutateAsync: vi.fn() };

function renderPage(canManage = true) {
  return render(
    <MemoryRouter>
      <MembersPage companyId="c1" canManage={canManage} />
    </MemoryRouter>,
  );
}

describe('MembersPage (GET /companies/:companyId/members)', () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({ user: { id: 'u1' } });
    useInviteMemberMutationMock.mockReturnValue(idleMutation);
    useUpdateMemberRoleMutationMock.mockReturnValue(idleMutation);
    useRemoveMemberMutationMock.mockReturnValue(idleMutation);
  });

  it('renders loading state while the members query is in flight', () => {
    useCompanyMembersQueryMock.mockReturnValue({ isLoading: true, error: null, data: undefined });
    renderPage();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders each member with name, email, and role badge', () => {
    useCompanyMembersQueryMock.mockReturnValue({ isLoading: false, error: null, data: members });
    renderPage();
    expect(screen.getByText('Ada Lovelace (you)')).toBeInTheDocument();
    expect(screen.getByText('ada@example.com')).toBeInTheDocument();
    expect(screen.getByText('Company Admin')).toBeInTheDocument();
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
    expect(screen.getByText('BA Member')).toBeInTheDocument();
    expect(screen.getByText('invited')).toBeInTheDocument();
  });

  it('hides row actions for the current user\'s own membership (Leave is the dedicated flow)', () => {
    useCompanyMembersQueryMock.mockReturnValue({ isLoading: false, error: null, data: members });
    renderPage();
    expect(screen.queryByRole('button', { name: /actions for ada lovelace/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /actions for grace hopper/i })).toBeInTheDocument();
  });

  it('hides all management actions when canManage is false', () => {
    useCompanyMembersQueryMock.mockReturnValue({ isLoading: false, error: null, data: members });
    renderPage(false);
    expect(screen.queryByRole('button', { name: /invite member/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /actions for grace hopper/i })).not.toBeInTheDocument();
  });

  it('renders EmptyState when there are no members', () => {
    useCompanyMembersQueryMock.mockReturnValue({ isLoading: false, error: null, data: [] });
    renderPage();
    expect(screen.getByText('No members yet')).toBeInTheDocument();
  });

  it('renders ForbiddenState on a 403 API error', () => {
    useCompanyMembersQueryMock.mockReturnValue({
      isLoading: false,
      error: new ApiError(403, undefined, 'nope'),
      data: undefined,
      refetch: vi.fn(),
    });
    renderPage();
    expect(screen.getByText('403')).toBeInTheDocument();
  });
});
