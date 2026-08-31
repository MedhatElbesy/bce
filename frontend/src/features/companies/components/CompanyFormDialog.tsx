import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { createCompanySchema, type CreateCompanyFormValues } from '../schemas';
import { ApiError } from '@/types/api';

interface CompanyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  defaultValues?: Partial<CreateCompanyFormValues>;
  onSubmit: (values: CreateCompanyFormValues) => Promise<unknown>;
}

/**
 * Shared by "Create Company" (WorkspaceSwitcher) and "Edit Company"
 * (CompanyDashboardPage) — both post the same three fields
 * (name/description/logo) to endpoints with identical validation
 * (create-company.dto.ts vs update-company.dto.ts differ only in whether
 * `name` is required; the create schema's stricter rule is safe to reuse
 * for edit too, since a Company can never legitimately have an empty name).
 */
export function CompanyFormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  defaultValues,
  onSubmit,
}: CompanyFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateCompanyFormValues>({
    resolver: zodResolver(createCompanySchema),
    defaultValues: { name: '', description: '', logo: '', ...defaultValues },
  });

  // Re-seed the form whenever the dialog is (re)opened with different
  // defaults (e.g. editing a different Company after navigating).
  useEffect(() => {
    if (open) reset({ name: '', description: '', logo: '', ...defaultValues });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (values: CreateCompanyFormValues) => {
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setError('root', { message: err.message });
      } else {
        setError('root', { message: 'Something went wrong. Try again.' });
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(submit)} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="company-name">Name</Label>
            <Input id="company-name" {...register('name')} />
            {errors.name ? <p className="text-xs text-[var(--color-destructive)]">{errors.name.message}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="company-description">Description</Label>
            <Input id="company-description" {...register('description')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="company-logo">Logo URL</Label>
            <Input id="company-logo" {...register('logo')} />
          </div>
          {errors.root ? <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p> : null}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : submitLabel}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
