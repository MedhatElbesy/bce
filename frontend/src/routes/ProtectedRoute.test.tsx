import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

const useAuthMock = vi.fn();
vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => useAuthMock(),
}));

function renderProtected(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/auth/login" element={<div>Login Page</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/w/personal" element={<div>Personal Workspace</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('shows a loading state while the session is being confirmed, not the protected screen or a redirect', () => {
    useAuthMock.mockReturnValue({ isAuthenticated: false, isBootstrapping: true });
    renderProtected('/w/personal');
    expect(screen.queryByText('Personal Workspace')).not.toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('redirects an unauthenticated user to /auth/login', () => {
    useAuthMock.mockReturnValue({ isAuthenticated: false, isBootstrapping: false });
    renderProtected('/w/personal');
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('renders the protected screen once a session is confirmed', () => {
    useAuthMock.mockReturnValue({ isAuthenticated: true, isBootstrapping: false });
    renderProtected('/w/personal');
    expect(screen.getByText('Personal Workspace')).toBeInTheDocument();
  });
});
