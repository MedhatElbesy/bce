import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { WorkspaceProvider } from './WorkspaceProvider';
import { useWorkspace } from './useWorkspace';
import type { NavigationContextResponse } from '@/types/navigation';

const useNavigationContextQueryMock = vi.fn();
vi.mock('./queries', () => ({
  useNavigationContextQuery: () => useNavigationContextQueryMock(),
}));

const context: NavigationContextResponse = {
  user: { id: 'u1', name: 'Ada', email: 'ada@example.com' },
  personalWorkspaceAvailable: true,
  companies: [
    {
      id: 'c1',
      name: 'Acme',
      role: 'company_admin',
      businesses: [{ id: 'b1', name: 'Acme West' }],
    },
  ],
};

function Probe() {
  const { current } = useWorkspace();
  return <pre data-testid="workspace">{JSON.stringify(current)}</pre>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/w/personal"
          element={
            <WorkspaceProvider>
              <Probe />
            </WorkspaceProvider>
          }
        />
        <Route
          path="/w/company/:companyId"
          element={
            <WorkspaceProvider>
              <Probe />
            </WorkspaceProvider>
          }
        />
        <Route
          path="/w/company/:companyId/business/:businessId"
          element={
            <WorkspaceProvider>
              <Probe />
            </WorkspaceProvider>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('WorkspaceProvider (URL selects, GET /dashboard/context confirms)', () => {
  it('resolves Personal without needing the navigation context to have loaded', () => {
    useNavigationContextQueryMock.mockReturnValue({ data: undefined, isLoading: true });
    renderAt('/w/personal');
    expect(JSON.parse(screen.getByTestId('workspace').textContent!)).toEqual({ type: 'personal' });
  });

  it('resolves Company from :companyId once the context confirms it', () => {
    useNavigationContextQueryMock.mockReturnValue({ data: context, isLoading: false });
    renderAt('/w/company/c1');
    expect(JSON.parse(screen.getByTestId('workspace').textContent!)).toEqual({
      type: 'company',
      companyId: 'c1',
      companyName: 'Acme',
      role: 'company_admin',
    });
  });

  it('resolves Business from :companyId/:businessId once the context confirms both', () => {
    useNavigationContextQueryMock.mockReturnValue({ data: context, isLoading: false });
    renderAt('/w/company/c1/business/b1');
    expect(JSON.parse(screen.getByTestId('workspace').textContent!)).toEqual({
      type: 'business',
      companyId: 'c1',
      companyName: 'Acme',
      role: 'company_admin',
      businessId: 'b1',
      businessName: 'Acme West',
    });
  });

  it('is unresolved for a companyId the context does not grant (never trusts the URL alone)', () => {
    useNavigationContextQueryMock.mockReturnValue({ data: context, isLoading: false });
    renderAt('/w/company/does-not-exist');
    expect(JSON.parse(screen.getByTestId('workspace').textContent!)).toEqual({ type: 'unresolved' });
  });

  it('is unresolved while the context is still loading for a non-Personal URL', () => {
    useNavigationContextQueryMock.mockReturnValue({ data: undefined, isLoading: true });
    renderAt('/w/company/c1');
    expect(JSON.parse(screen.getByTestId('workspace').textContent!)).toEqual({ type: 'unresolved' });
  });
});
