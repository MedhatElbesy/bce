import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateProjectDialog } from './CreateProjectDialog';
import { ApiError } from '@/types/api';

const useCreateProjectMutationMock = vi.fn();
vi.mock('../queries', () => ({
  useCreateProjectMutation: (...args: unknown[]) => useCreateProjectMutationMock(...args),
}));

describe('CreateProjectDialog (POST /projects, CreateProjectDto)', () => {
  it('Personal scope: rejects an empty name before calling the backend', async () => {
    const mutateAsync = vi.fn();
    useCreateProjectMutationMock.mockReturnValue({ mutateAsync });
    const onCreated = vi.fn();
    render(<CreateProjectDialog scope={{ kind: 'personal' }} open onOpenChange={vi.fn()} onCreated={onCreated} />);

    await userEvent.click(screen.getByRole('button', { name: /create project/i }));
    expect(await screen.findByText('Name is required.')).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('Personal scope: submits ownerType=individual with no businessId, then navigates via onCreated', async () => {
    const created = { id: 'p1', ownerType: 'individual' as const, name: 'My App', status: 'draft' as const, createdBy: 'u1' };
    const mutateAsync = vi.fn().mockResolvedValue(created);
    useCreateProjectMutationMock.mockReturnValue({ mutateAsync });
    const onOpenChange = vi.fn();
    const onCreated = vi.fn();
    render(<CreateProjectDialog scope={{ kind: 'personal' }} open onOpenChange={onOpenChange} onCreated={onCreated} />);

    await userEvent.type(screen.getByLabelText('Name'), 'My App');
    await userEvent.click(screen.getByRole('button', { name: /create project/i }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith({ ownerType: 'individual', name: 'My App' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(onCreated).toHaveBeenCalledWith(created);
  });

  it('Company scope: requires choosing a Business, and submits businessId (never companyId)', async () => {
    const created = {
      id: 'p2',
      ownerType: 'company' as const,
      companyId: 'c1',
      businessId: 'b1',
      name: 'Company Project',
      status: 'draft' as const,
      createdBy: 'u1',
    };
    const mutateAsync = vi.fn().mockResolvedValue(created);
    useCreateProjectMutationMock.mockReturnValue({ mutateAsync });
    render(
      <CreateProjectDialog
        scope={{ kind: 'company', companyId: 'c1', businesses: [{ id: 'b1', name: 'West' }] }}
        open
        onOpenChange={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    await userEvent.type(screen.getByLabelText('Name'), 'Company Project');
    await userEvent.click(screen.getByRole('button', { name: /create project/i }));

    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ ownerType: 'company', businessId: 'b1', name: 'Company Project' }),
    );
    expect(mutateAsync.mock.calls[0][0]).not.toHaveProperty('companyId');
  });

  it('Company scope with zero Businesses: explains the constraint instead of faking a create action', () => {
    render(
      <CreateProjectDialog
        scope={{ kind: 'company', companyId: 'c1', businesses: [] }}
        open
        onOpenChange={vi.fn()}
        onCreated={vi.fn()}
      />,
    );
    expect(screen.getByText(/no businesses yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create project/i })).not.toBeInTheDocument();
  });

  it('renders a backend error inline instead of closing on failure', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new ApiError(403, undefined, 'You do not have access to this Business.'));
    useCreateProjectMutationMock.mockReturnValue({ mutateAsync });
    const onOpenChange = vi.fn();
    render(<CreateProjectDialog scope={{ kind: 'personal' }} open onOpenChange={onOpenChange} onCreated={vi.fn()} />);

    await userEvent.type(screen.getByLabelText('Name'), 'My App');
    await userEvent.click(screen.getByRole('button', { name: /create project/i }));

    expect(await screen.findByText('You do not have access to this Business.')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
