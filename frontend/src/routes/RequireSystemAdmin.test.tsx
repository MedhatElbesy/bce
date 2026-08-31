import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RequireSystemAdmin } from './RequireSystemAdmin';

const useAuthMock = vi.fn();
vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => useAuthMock(),
}));

function renderGuarded() {
  return render(
    <MemoryRouter initialEntries={['/system']}>
      <Routes>
        <Route element={<RequireSystemAdmin />}>
          <Route path="/system" element={<div>System Dashboard</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('RequireSystemAdmin (System Admin nav/route visibility)', () => {
  it('renders a Forbidden state, not the System area, for a non-admin user', () => {
    useAuthMock.mockReturnValue({ user: { isSystemAdmin: false } });
    renderGuarded();
    expect(screen.queryByText('System Dashboard')).not.toBeInTheDocument();
    expect(screen.getByText('403')).toBeInTheDocument();
  });

  it('renders a Forbidden state when there is no user yet (never defaults System access open)', () => {
    useAuthMock.mockReturnValue({ user: null });
    renderGuarded();
    expect(screen.queryByText('System Dashboard')).not.toBeInTheDocument();
  });

  it('renders the System area only when PublicUser.isSystemAdmin is true', () => {
    useAuthMock.mockReturnValue({ user: { isSystemAdmin: true } });
    renderGuarded();
    expect(screen.getByText('System Dashboard')).toBeInTheDocument();
  });
});
