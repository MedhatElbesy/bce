import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProjectsListPage } from './ProjectsListPage';
import { ApiError } from '@/types/api';
import type { ProjectResponse } from '@/types/projects';

const useMyProjectsQueryMock = vi.fn();
vi.mock('../queries', () => ({
  useMyProjectsQuery: () => useMyProjectsQueryMock(),
  // CreateProjectDialog is always mounted (Radix Dialog only hides its
  // portal when closed, the component itself still renders) — its own
  // mutation hook needs a safe stub here too.
  useCreateProjectMutation: () => ({ mutateAsync: vi.fn() }),
}));

function renderPage(scope: Parameters<typeof ProjectsListPage>[0]['scope']) {
  return render(
    <MemoryRouter>
      <ProjectsListPage scope={scope} projectPath={(id) => `/projects/${id}`} />
    </MemoryRouter>,
  );
}

const personalProject: ProjectResponse = {
  id: 'p1',
  ownerType: 'individual',
  ownerUserId: 'u1',
  name: 'My App',
  status: 'draft',
  artifactType: 'USER_STORY',
  createdBy: 'u1',
};
const companyAProject: ProjectResponse = {
  id: 'p2',
  ownerType: 'company',
  companyId: 'ca',
  businessId: 'ba',
  name: 'Company A Project',
  status: 'active',
  artifactType: 'USER_STORY',
  createdBy: 'u1',
};
const companyBProject: ProjectResponse = {
  id: 'p3',
  ownerType: 'company',
  companyId: 'cb',
  businessId: 'bb',
  name: 'Company B Project',
  status: 'active',
  artifactType: 'USER_STORY',
  createdBy: 'u2',
};

describe('ProjectsListPage (GET /projects, client-filtered by workspace scope)', () => {
  it('renders loading state while the query is in flight', () => {
    useMyProjectsQueryMock.mockReturnValue({ isLoading: true, error: null, data: undefined });
    renderPage({ kind: 'personal' });
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders an empty state with a Create action when there are no projects in scope', () => {
    useMyProjectsQueryMock.mockReturnValue({ isLoading: false, error: null, data: [] });
    renderPage({ kind: 'personal' });
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /create project/i }).length).toBeGreaterThan(0);
  });

  it('renders only Personal projects on a Personal scope, never a Company project', () => {
    useMyProjectsQueryMock.mockReturnValue({
      isLoading: false,
      error: null,
      data: [personalProject, companyAProject],
    });
    renderPage({ kind: 'personal' });
    expect(screen.getByText('My App')).toBeInTheDocument();
    expect(screen.queryByText('Company A Project')).not.toBeInTheDocument();
  });

  it('renders only Company A projects on a Company A scope, never Company B', () => {
    useMyProjectsQueryMock.mockReturnValue({
      isLoading: false,
      error: null,
      data: [personalProject, companyAProject, companyBProject],
    });
    renderPage({ kind: 'company', companyId: 'ca', businesses: [] });
    expect(screen.getByText('Company A Project')).toBeInTheDocument();
    expect(screen.queryByText('Company B Project')).not.toBeInTheDocument();
    expect(screen.queryByText('My App')).not.toBeInTheDocument();
  });

  it('the Create project action is always available', () => {
    useMyProjectsQueryMock.mockReturnValue({ isLoading: false, error: null, data: [personalProject] });
    renderPage({ kind: 'personal' });
    expect(screen.getByRole('button', { name: /create project/i })).toBeInTheDocument();
  });

  it('renders ForbiddenState on a 403', () => {
    useMyProjectsQueryMock.mockReturnValue({
      isLoading: false,
      error: new ApiError(403, undefined, 'nope'),
      data: undefined,
      refetch: vi.fn(),
    });
    renderPage({ kind: 'personal' });
    expect(screen.getByText('403')).toBeInTheDocument();
  });
});
