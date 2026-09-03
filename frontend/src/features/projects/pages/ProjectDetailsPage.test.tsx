import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProjectDetailsPage } from './ProjectDetailsPage';
import { ApiError } from '@/types/api';
import type { ProjectResponse } from '@/types/projects';

const useProjectQueryMock = vi.fn();
const useArchiveProjectMutationMock = vi.fn();
const useUpdateProjectMutationMock = vi.fn();
vi.mock('../queries', () => ({
  useProjectQuery: (...args: unknown[]) => useProjectQueryMock(...args),
  useArchiveProjectMutation: (...args: unknown[]) => useArchiveProjectMutationMock(...args),
  useUpdateProjectMutation: (...args: unknown[]) => useUpdateProjectMutationMock(...args),
}));

const idleMutation = { mutateAsync: vi.fn() };

function renderPage() {
  return render(
    <MemoryRouter>
      <ProjectDetailsPage projectId="p1" backTo="/projects" requirementsPath="/projects/p1/requirements" />
    </MemoryRouter>,
  );
}

const project: ProjectResponse = {
  id: 'p1',
  ownerType: 'individual',
  ownerUserId: 'u1',
  name: 'My App',
  status: 'draft',
  artifactType: 'USER_STORY',
  createdBy: 'u1',
  objective: 'Ship the thing',
};

describe('ProjectDetailsPage (GET/PATCH/POST .../archive /projects/:projectId)', () => {
  beforeEach(() => {
    useUpdateProjectMutationMock.mockReturnValue(idleMutation);
    useArchiveProjectMutationMock.mockReturnValue(idleMutation);
  });

  it('renders a loading skeleton while the query is in flight', () => {
    useProjectQueryMock.mockReturnValue({ isLoading: true, error: null, data: undefined });
    renderPage();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders the project name, status, and only the Brief fields the backend actually returned', () => {
    useProjectQueryMock.mockReturnValue({ isLoading: false, error: null, data: project });
    renderPage();
    expect(screen.getByRole('heading', { name: 'My App' })).toBeInTheDocument();
    expect(screen.getByText('draft')).toBeInTheDocument();
    expect(screen.getByText('Ship the thing')).toBeInTheDocument();
    // businessProblem was never set on this fixture — must not render a blank field for it.
    expect(screen.queryByText('Business Problem')).not.toBeInTheDocument();
  });

  it('provides a Requirements entry point without implementing Requirements itself', () => {
    useProjectQueryMock.mockReturnValue({ isLoading: false, error: null, data: project });
    renderPage();
    const link = screen.getByRole('link', { name: /open requirements/i });
    expect(link).toHaveAttribute('href', '/projects/p1/requirements');
  });

  it('opens the Edit dialog', async () => {
    useProjectQueryMock.mockReturnValue({ isLoading: false, error: null, data: project });
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /^edit$/i }));
    expect(screen.getByRole('heading', { name: /edit project/i })).toBeInTheDocument();
  });

  it('archives the project via the confirm dialog', async () => {
    const mutateAsync = vi.fn().mockResolvedValue({ ...project, status: 'archived' });
    useArchiveProjectMutationMock.mockReturnValue({ mutateAsync });
    useProjectQueryMock.mockReturnValue({ isLoading: false, error: null, data: project });
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: /^archive$/i }));
    await screen.findByRole('heading', { name: /archive project/i });
    // Radix aria-hides everything outside the open dialog's portal
    // (including the page's own Archive button), so exactly one
    // accessible "Archive" button remains: the dialog's confirm button.
    const confirmButton = screen.getByRole('button', { name: /^archive$/i });
    // Radix's scroll-lock also sets pointer-events:none on <body> while
    // the dialog is open, which trips userEvent's pointer-events guard in
    // jsdom even though the target is inside the open dialog itself —
    // fireEvent bypasses that guard, same real onClick handler either way.
    fireEvent.click(confirmButton);

    await waitFor(() => expect(mutateAsync).toHaveBeenCalled());
  });

  it('hides the Archive action once already archived', () => {
    useProjectQueryMock.mockReturnValue({ isLoading: false, error: null, data: { ...project, status: 'archived' } });
    renderPage();
    expect(screen.queryByRole('button', { name: /^archive$/i })).not.toBeInTheDocument();
  });

  it('renders NotFoundState on a 404', () => {
    useProjectQueryMock.mockReturnValue({
      isLoading: false,
      error: new ApiError(404, undefined, 'nope'),
      data: undefined,
      refetch: vi.fn(),
    });
    renderPage();
    expect(screen.getByText('404')).toBeInTheDocument();
  });

  it('renders ForbiddenState on a 403', () => {
    useProjectQueryMock.mockReturnValue({
      isLoading: false,
      error: new ApiError(403, undefined, 'nope'),
      data: undefined,
      refetch: vi.fn(),
    });
    renderPage();
    expect(screen.getByText('403')).toBeInTheDocument();
  });
});
