import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import {
  useMyProjectsQuery,
  useProjectQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useArchiveProjectMutation,
} from './queries';
import type { ProjectResponse } from '@/types/projects';

const getMock = vi.fn();
const postMock = vi.fn();
const patchMock = vi.fn();
vi.mock('@/api/client', () => ({
  apiClient: {
    get: (...args: unknown[]) => getMock(...args),
    post: (...args: unknown[]) => postMock(...args),
    patch: (...args: unknown[]) => patchMock(...args),
    delete: vi.fn(),
  },
}));

const project: ProjectResponse = {
  id: 'p1',
  ownerType: 'individual',
  name: 'Acme Website',
  status: 'draft',
  artifactType: 'USER_STORY',
  createdBy: 'u1',
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

// Real queries.ts + api/projects.ts, only apiClient itself mocked — proves
// the exact endpoint/method/payload each hook sends, per this module's
// Phase 20 "Project API/query layer" test requirement.
describe('Project query/mutation layer (backend/src/projects/projects.controller.ts)', () => {
  beforeEach(() => {
    getMock.mockReset();
    postMock.mockReset();
    patchMock.mockReset();
  });

  it('useMyProjectsQuery calls GET /projects', async () => {
    getMock.mockResolvedValue([project]);
    const { result } = renderHook(() => useMyProjectsQuery(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getMock).toHaveBeenCalledWith('/projects');
    expect(result.current.data).toEqual([project]);
  });

  it('useProjectQuery calls GET /projects/:projectId', async () => {
    getMock.mockResolvedValue(project);
    const { result } = renderHook(() => useProjectQuery('p1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getMock).toHaveBeenCalledWith('/projects/p1');
  });

  it('useCreateProjectMutation POSTs /projects with the exact CreateProjectDto-shaped payload', async () => {
    postMock.mockResolvedValue(project);
    const { result } = renderHook(() => useCreateProjectMutation(), { wrapper });
    await result.current.mutateAsync({ ownerType: 'individual', name: 'Acme Website' });
    expect(postMock).toHaveBeenCalledWith('/projects', { ownerType: 'individual', name: 'Acme Website' });
  });

  it('useCreateProjectMutation sends businessId for a Company project — never companyId', async () => {
    postMock.mockResolvedValue({ ...project, ownerType: 'company', companyId: 'c1', businessId: 'b1' });
    const { result } = renderHook(() => useCreateProjectMutation(), { wrapper });
    const payload = { ownerType: 'company' as const, businessId: 'b1', name: 'Company Project' };
    await result.current.mutateAsync(payload);
    expect(postMock).toHaveBeenCalledWith('/projects', payload);
    expect(postMock.mock.calls[0][1]).not.toHaveProperty('companyId');
  });

  it('useUpdateProjectMutation PATCHes /projects/:projectId with only the changed fields', async () => {
    patchMock.mockResolvedValue({ ...project, name: 'Renamed' });
    const { result } = renderHook(() => useUpdateProjectMutation('p1'), { wrapper });
    await result.current.mutateAsync({ name: 'Renamed' });
    expect(patchMock).toHaveBeenCalledWith('/projects/p1', { name: 'Renamed' });
  });

  it('useArchiveProjectMutation POSTs /projects/:projectId/archive with no body', async () => {
    postMock.mockResolvedValue({ ...project, status: 'archived' });
    const { result } = renderHook(() => useArchiveProjectMutation('p1'), { wrapper });
    await result.current.mutateAsync();
    expect(postMock).toHaveBeenCalledWith('/projects/p1/archive');
  });
});
