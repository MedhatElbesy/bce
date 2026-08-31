import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { inviteMemberSchema, type InviteMemberFormValues } from '../schemas';
import { useInviteMemberMutation } from '../queries';
import { ApiError } from '@/types/api';
import { toast } from '@/components/ui/use-toast';

export function InviteMemberDialog({
  companyId,
  open,
  onOpenChange,
}: {
  companyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const inviteMember = useInviteMemberMutation(companyId);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteMemberFormValues>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: '', role: 'ba_member' },
  });

  const submit = async (values: InviteMemberFormValues) => {
    try {
      await inviteMember.mutateAsync(values);
      toast({ title: 'Invitation sent', description: `${values.email} can now accept from their account.` });
      reset();
      onOpenChange(false);
    } catch (err) {
      // POST .../members/invite throws 409 when the user is already a
      // member or has a pending invitation (company-memberships.service.ts)
      // — surfaced inline, same as any other backend validation failure.
      setError('root', {
        message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a member</DialogTitle>
          <DialogDescription>They must already have an account with this email.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(submit)} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="invite-email">Email</Label>
            <Input id="invite-email" type="email" {...register('email')} />
            {errors.email ? <p className="text-xs text-[var(--color-destructive)]">{errors.email.message}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="invite-role">Role</Label>
            <select
              id="invite-role"
              className="flex h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
              {...register('role')}
            >
              <option value="ba_member">BA Member</option>
              <option value="company_admin">Company Admin</option>
            </select>
          </div>
          {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : 'Send invitation'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
