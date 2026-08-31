import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InviteMemberDialog } from './InviteMemberDialog';
import { ApiError } from '@/types/api';

const useInviteMemberMutationMock = vi.fn();
vi.mock('../queries', () => ({
  useInviteMemberMutation: (...args: unknown[]) => useInviteMemberMutationMock(...args),
}));

function setup(mutateAsync: ReturnType<typeof vi.fn>) {
  useInviteMemberMutationMock.mockReturnValue({ mutateAsync });
  const onOpenChange = vi.fn();
  render(<InviteMemberDialog companyId="c1" open onOpenChange={onOpenChange} />);
  return { onOpenChange };
}

describe('InviteMemberDialog (POST /companies/:companyId/members/invite)', () => {
  it('rejects an invalid email before calling the backend', async () => {
    const mutateAsync = vi.fn();
    setup(mutateAsync);
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: /send invitation/i }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('submits email + role and closes the dialog on success', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    const { onOpenChange } = setup(mutateAsync);
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com');
    await userEvent.click(screen.getByRole('button', { name: /send invitation/i }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith({ email: 'new@example.com', role: 'ba_member' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it('renders the backend conflict message inline instead of closing (409: already a member)', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new ApiError(409, undefined, 'This user is already a member or has a pending invitation.'));
    const { onOpenChange } = setup(mutateAsync);
    await userEvent.type(screen.getByLabelText('Email'), 'existing@example.com');
    await userEvent.click(screen.getByRole('button', { name: /send invitation/i }));
    expect(await screen.findByText('This user is already a member or has a pending invitation.')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
