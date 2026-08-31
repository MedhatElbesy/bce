import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { createPersonalProjectSchema, createCompanyProjectSchema } from '../schemas';
import { useCreateProjectMutation } from '../queries';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import type { ProjectListScope } from '../scope';
import type { ProjectResponse } from '@/types/projects';

interface CreateProjectDialogProps {
  scope: ProjectListScope;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (project: ProjectResponse) => void;
}

/**
 * Two variants driven entirely by the workspace scope the dialog is opened
 * from — never a field the user picks themselves (create-project.dto.ts's
 * `ownerType` is set from context, matching how ProjectAccessGuard already
 * treats ownership as fixed at creation, never a client choice beyond
 * which Business within an already-authorized Company).
 */
export function CreateProjectDialog({ scope, open, onOpenChange, onCreated }: CreateProjectDialogProps) {
  if (scope.kind === 'personal') {
    return <PersonalForm open={open} onOpenChange={onOpenChange} onCreated={onCreated} />;
  }
  if (scope.kind === 'company') {
    return <CompanyForm scope={scope} open={open} onOpenChange={onOpenChange} onCreated={onCreated} />;
  }
  return <BusinessForm scope={scope} open={open} onOpenChange={onOpenChange} onCreated={onCreated} />;
}

function PersonalForm({
  open,
  onOpenChange,
  onCreated,
}: Pick<CreateProjectDialogProps, 'open' | 'onOpenChange' | 'onCreated'>) {
  const createProject = useCreateProjectMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(createPersonalProjectSchema), defaultValues: { name: '' } });

  useEffect(() => {
    if (open) reset({ name: '' });
  }, [open, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      const created = await createProject.mutateAsync({ ownerType: 'individual', name: values.name });
      toast({ title: 'Project created' });
      onOpenChange(false);
      onCreated(created);
    } catch (err) {
      setError('root', { message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>You can add the project brief afterward from the project's page.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" {...register('name')} />
            {errors.name ? <p className="text-xs text-[var(--color-destructive)]">{errors.name.message}</p> : null}
          </div>
          {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create project'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CompanyForm({
  scope,
  open,
  onOpenChange,
  onCreated,
}: { scope: Extract<ProjectListScope, { kind: 'company' }> } & Pick<
  CreateProjectDialogProps,
  'open' | 'onOpenChange' | 'onCreated'
>) {
  const createProject = useCreateProjectMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createCompanyProjectSchema),
    defaultValues: { name: '', businessId: scope.businesses[0]?.id ?? '' },
  });

  useEffect(() => {
    if (open) reset({ name: '', businessId: scope.businesses[0]?.id ?? '' });
  }, [open, reset, scope.businesses]);

  const noBusinesses = scope.businesses.length === 0;

  const submit = handleSubmit(async (values) => {
    try {
      const created = await createProject.mutateAsync({
        ownerType: 'company',
        businessId: values.businessId,
        name: values.name,
      });
      toast({ title: 'Project created' });
      onOpenChange(false);
      onCreated(created);
    } catch (err) {
      setError('root', { message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>You can add the project brief afterward from the project's page.</DialogDescription>
        </DialogHeader>
        {noBusinesses ? (
          <p className="text-sm text-[var(--color-muted-foreground)]">
            This company has no Businesses yet. A Company Project is always created under a Business — add a
            Business first, then create the project from here.
          </p>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="project-name">Name</Label>
              <Input id="project-name" {...register('name')} />
              {errors.name ? <p className="text-xs text-[var(--color-destructive)]">{errors.name.message}</p> : null}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="project-business">Business</Label>
              <select
                id="project-business"
                className="flex h-9 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
                {...register('businessId')}
              >
                {scope.businesses.map((business) => (
                  <option key={business.id} value={business.id}>
                    {business.name}
                  </option>
                ))}
              </select>
              {errors.businessId ? (
                <p className="text-xs text-[var(--color-destructive)]">{errors.businessId.message}</p>
              ) : null}
            </div>
            {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating…' : 'Create project'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function BusinessForm({
  scope,
  open,
  onOpenChange,
  onCreated,
}: { scope: Extract<ProjectListScope, { kind: 'business' }> } & Pick<
  CreateProjectDialogProps,
  'open' | 'onOpenChange' | 'onCreated'
>) {
  const createProject = useCreateProjectMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(createPersonalProjectSchema), defaultValues: { name: '' } });

  useEffect(() => {
    if (open) reset({ name: '' });
  }, [open, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      const created = await createProject.mutateAsync({
        ownerType: 'company',
        businessId: scope.businessId,
        name: values.name,
      });
      toast({ title: 'Project created' });
      onOpenChange(false);
      onCreated(created);
    } catch (err) {
      setError('root', { message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>You can add the project brief afterward from the project's page.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" {...register('name')} />
            {errors.name ? <p className="text-xs text-[var(--color-destructive)]">{errors.name.message}</p> : null}
          </div>
          {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create project'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
