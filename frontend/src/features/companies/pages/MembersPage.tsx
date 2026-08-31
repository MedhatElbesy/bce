import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/states/LoadingState';
import { EmptyState } from '@/components/states/EmptyState';
import { ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states/StatusStates';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/features/auth/useAuth';
import { ApiError, NetworkError } from '@/types/api';
import type { CompanyRole } from '@/types/companies';
import { useCompanyMembersQuery, useRemoveMemberMutation, useUpdateMemberRoleMutation } from '../queries';
import { InviteMemberDialog } from '../components/InviteMemberDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MemberRow } from '../components/MemberRow';

export function MembersPage({ companyId, canManage }: { companyId: string; canManage: boolean }) {
  const { user } = useAuth();
  const membersQuery = useCompanyMembersQuery(companyId);
  const updateRole = useUpdateMemberRoleMutation(companyId);
  const removeMember = useRemoveMemberMutation(companyId);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ userId: string; name: string } | null>(null);

  const handleChangeRole = async (userId: string, role: CompanyRole) => {
    try {
      await updateRole.mutateAsync({ userId, role });
      toast({ title: 'Role updated' });
    } catch (err) {
      // A Company must always have at least one Company Admin — the
      // service throws 409 for the demotion that would break that
      // invariant; there is no separate frontend rule duplicating it.
      toast({
        title: 'Could not update role',
        description: err instanceof ApiError ? err.message : 'Something went wrong.',
        variant: 'destructive',
      });
    }
  };

  if (membersQuery.isLoading) return <LoadingState rows={4} />;
  if (membersQuery.error) {
    const err = membersQuery.error;
    if (err instanceof ApiError && err.isForbidden) return <ForbiddenState />;
    if (err instanceof ApiError && err.isNotFound) return <NotFoundState />;
    if (err instanceof NetworkError) return <NetworkErrorState onRetry={() => membersQuery.refetch()} />;
    return <NetworkErrorState onRetry={() => membersQuery.refetch()} />;
  }

  const members = membersQuery.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Members</h1>
        {canManage ? (
          <Button size="sm" onClick={() => setInviteOpen(true)}>
            <Plus className="mr-1 h-4 w-4" />
            Invite member
          </Button>
        ) : null}
      </div>

      {members.length === 0 ? (
        <EmptyState title="No members yet" description="Invite someone to get started." />
      ) : (
        <div className="flex flex-col gap-2">
          {members.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              canManage={canManage}
              isSelf={member.user.id === user?.id}
              onChangeRole={(role) => void handleChangeRole(member.user.id, role)}
              onRemove={() => setRemoveTarget({ userId: member.user.id, name: member.user.name })}
            />
          ))}
        </div>
      )}

      <InviteMemberDialog companyId={companyId} open={inviteOpen} onOpenChange={setInviteOpen} />

      <ConfirmDialog
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove member"
        description={
          removeTarget
            ? `${removeTarget.name} will lose access to this company. This can't be undone from here — they would need a new invitation.`
            : ''
        }
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!removeTarget) return;
          await removeMember.mutateAsync(removeTarget.userId);
          toast({ title: 'Member removed' });
        }}
      />
    </div>
  );
}
