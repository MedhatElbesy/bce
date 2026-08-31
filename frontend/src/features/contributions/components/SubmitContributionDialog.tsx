import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import { useAccessibleLibraries } from '@/features/libraries/queries';
import { useLibraryRootItems } from '@/features/libraries/queries';
import { useSubmitContributionMutation } from '../queries';
import { submitContributionSchema, type SubmitContributionFormData } from '../schemas';
import type { LibraryItemResponse } from '@/types/library-items';

interface SubmitContributionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function flattenLibraryItems(items: LibraryItemResponse[]): LibraryItemResponse[] {
  const result: LibraryItemResponse[] = [];
  for (const item of items) {
    result.push(item);
    if (item.children && item.children.length > 0) {
      result.push(...flattenLibraryItems(item.children));
    }
  }
  return result;
}

function isContributableType(type: string): boolean {
  return type === 'FEATURE' || type === 'FLOW';
}

export function SubmitContributionDialog({ open, onOpenChange }: SubmitContributionDialogProps) {
  const {
    control,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SubmitContributionFormData>({
    resolver: zodResolver(submitContributionSchema),
    defaultValues: { sourceLibraryId: '', sourceItemId: '' },
  });

  const selectedLibraryId = watch('sourceLibraryId');
  const [selectedItems, setSelectedItems] = useState<LibraryItemResponse[]>([]);

  const { data: libraries, isLoading: librariesLoading } = useAccessibleLibraries();
  const { data: libraryItems, isLoading: itemsLoading } = useLibraryRootItems(selectedLibraryId);
  const submitContribution = useSubmitContributionMutation();

  useEffect(() => {
    if (selectedLibraryId && libraryItems) {
      setSelectedItems(flattenLibraryItems(libraryItems));
    } else {
      setSelectedItems([]);
    }
  }, [selectedLibraryId, libraryItems]);

  useEffect(() => {
    if (open) {
      reset({ sourceLibraryId: '', sourceItemId: '' });
    }
  }, [open, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      await submitContribution.mutateAsync(values);
      toast({ title: 'Contribution submitted for review' });
      onOpenChange(false);
    } catch (err) {
      setError('root', { message: err instanceof ApiError ? err.message : 'Something went wrong. Try again.' });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit Contribution</DialogTitle>
          <DialogDescription>
            Submit a Feature or Flow from your personal or company library to the System Library.
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="library-select">Library</Label>
            <Controller
              name="sourceLibraryId"
              control={control}
              render={({ field }) => (
                <>
                  <select
                    id="library-select"
                    {...field}
                    className="rounded border border-gray-300 bg-white px-3 py-2 text-sm"
                    disabled={librariesLoading || isSubmitting}
                  >
                    <option value="">Select a library…</option>
                    {libraries?.map((lib) => (
                      <option key={lib.id} value={lib.id}>
                        {lib.name}
                      </option>
                    ))}
                  </select>
                  {errors.sourceLibraryId && (
                    <p className="text-xs text-[var(--color-destructive)]">{errors.sourceLibraryId.message}</p>
                  )}
                </>
              )}
            />
          </div>

          {selectedLibraryId && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="item-select">Item</Label>
              <Controller
                name="sourceItemId"
                control={control}
                render={({ field }) => (
                  <>
                    {itemsLoading ? (
                      <div className="text-sm text-gray-500">Loading items…</div>
                    ) : selectedItems.length === 0 ? (
                      <div className="text-sm text-gray-500">No items available</div>
                    ) : (
                      <select
                        id="item-select"
                        {...field}
                        className="rounded border border-gray-300 bg-white px-3 py-2 text-sm"
                        disabled={isSubmitting}
                      >
                        <option value="">Select an item…</option>
                        {selectedItems
                          .filter((item) => isContributableType(item.type))
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} ({item.type})
                            </option>
                          ))}
                      </select>
                    )}
                    {errors.sourceItemId && (
                      <p className="text-xs text-[var(--color-destructive)]">{errors.sourceItemId.message}</p>
                    )}
                  </>
                )}
              />
            </div>
          )}

          {errors.root && <p className="text-sm text-[var(--color-destructive)]">{errors.root.message}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting…' : 'Submit'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
