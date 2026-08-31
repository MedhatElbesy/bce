import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { updateProjectSchema, type UpdateProjectFormValues } from '../schemas';
import { useUpdateProjectMutation } from '../queries';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import type { ProjectResponse } from '@/types/projects';

const briefFields: { key: keyof UpdateProjectFormValues; label: string }[] = [
  { key: 'businessProblem', label: 'Business Problem' },
  { key: 'objective', label: 'Objective' },
  { key: 'targetUsers', label: 'Target Users' },
  { key: 'businessContext', label: 'Business Context' },
  { key: 'highLevelScope', label: 'High-Level Scope' },
  { key: 'outOfScope', label: 'Out of Scope' },
  { key: 'domain', label: 'Domain' },
  { key: 'additionalNotes', label: 'Additional Notes' },
];

export function EditProjectDialog({
  project,
  open,
  onOpenChange,
}: {
  project: ProjectResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updateProject = useUpdateProjectMutation(project.id);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProjectFormValues>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: toFormValues(project),
  });

  useEffect(() => {
    if (open) reset(toFormValues(project));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project]);

  const submit = handleSubmit(async (values) => {
    try {
      await updateProject.mutateAsync(values);
      toast({ title: 'Project updated' });
      onOpenChange(false);
    } catch (err) {
      setError('root', { message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit project</DialogTitle>
          <DialogDescription>Only fields the backend actually stores are shown here.</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-project-name">Name</Label>
            <Input id="edit-project-name" {...register('name')} />
            {errors.name ? <p className="text-xs text-[var(--color-destructive)]">{errors.name.message}</p> : null}
          </div>
          {briefFields.map(({ key, label }) => (
            <div className="flex flex-col gap-1.5" key={key}>
              <Label htmlFor={`edit-project-${key}`}>{label}</Label>
              <Textarea id={`edit-project-${key}`} {...register(key)} />
            </div>
          ))}
          {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function toFormValues(project: ProjectResponse): UpdateProjectFormValues {
  return {
    name: project.name,
    businessProblem: project.businessProblem ?? '',
    objective: project.objective ?? '',
    targetUsers: project.targetUsers ?? '',
    businessContext: project.businessContext ?? '',
    highLevelScope: project.highLevelScope ?? '',
    outOfScope: project.outOfScope ?? '',
    domain: project.domain ?? '',
    additionalNotes: project.additionalNotes ?? '',
  };
}
