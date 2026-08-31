import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { updateRequirementSchema, type UpdateRequirementFormValues } from '../schemas';
import { useUpdateRequirementMutation } from '../queries';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import type { RequirementResponse } from '@/types/requirements';

// title is the only field UpdateRequirementDto accepts
// (backend/src/requirements/dto/update-requirement.dto.ts) — no other
// field is offered, per this module's Phase 9 ("if the actual backend
// only permits editing the title, then the frontend only edits the title").
export function EditRequirementDialog({
  projectId,
  requirement,
  open,
  onOpenChange,
}: {
  projectId: string;
  requirement: RequirementResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updateRequirement = useUpdateRequirementMutation(projectId, requirement.id);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateRequirementFormValues>({
    resolver: zodResolver(updateRequirementSchema),
    defaultValues: { title: requirement.title },
  });

  useEffect(() => {
    if (open) reset({ title: requirement.title });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requirement.title]);

  const submit = handleSubmit(async (values) => {
    try {
      await updateRequirement.mutateAsync(values);
      toast({ title: 'Requirement updated' });
      onOpenChange(false);
    } catch (err) {
      setError('root', { message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit requirement</DialogTitle>
          <DialogDescription>Only the title is editable here — the backend accepts no other field.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-requirement-title">Title</Label>
            <Input id="edit-requirement-title" {...register('title')} />
            {errors.title ? <p className="text-xs text-[var(--color-destructive)]">{errors.title.message}</p> : null}
          </div>
          {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
