import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { createRequirementSchema, type CreateRequirementFormValues } from '../schemas';
import { useCreateRequirementMutation } from '../queries';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import type { RequirementResponse } from '@/types/requirements';

export function CreateRequirementDialog({
  projectId,
  open,
  onOpenChange,
  onCreated,
  builderPathFor,
}: {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (requirement: RequirementResponse) => void;
  builderPathFor?: (requirementId: string) => string;
}) {
  const navigate = useNavigate();
  const createRequirement = useCreateRequirementMutation(projectId);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateRequirementFormValues>({
    resolver: zodResolver(createRequirementSchema),
    defaultValues: { title: '' },
  });

  useEffect(() => {
    if (open) reset({ title: '' });
  }, [open, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      const created = await createRequirement.mutateAsync(values);
      toast({ title: 'Requirement created' });
      onOpenChange(false);
      onCreated(created);
      if (builderPathFor) {
        navigate(builderPathFor(created.id));
      }
    } catch (err) {
      setError('root', { message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create requirement</DialogTitle>
          <DialogDescription>
            Selections, rendering, and generated content are added afterward from the Builder.
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="requirement-title">Title</Label>
            <Input id="requirement-title" {...register('title')} />
            {errors.title ? <p className="text-xs text-[var(--color-destructive)]">{errors.title.message}</p> : null}
          </div>
          {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create requirement'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
