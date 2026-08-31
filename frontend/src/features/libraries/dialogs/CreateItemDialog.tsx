import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateLibraryItemMutation } from '../queries';
import { ValidationErrorBanner } from '@/components/states';

const createItemSchema = z.object({
  type: z.enum(['Feature', 'Flow', 'Template', 'GenerationRule'] as const),
  name: z.string().min(1).max(300),
  description: z.string().optional(),
  displayOrder: z.number().int().optional(),
  parentId: z.string().optional(),
  content: z.record(z.string(), z.unknown()).optional(),
  components: z.record(z.string(), z.unknown()).optional(),
  variables: z.record(z.string(), z.unknown()).optional(),
  condition: z.record(z.string(), z.unknown()).optional(),
  action: z.record(z.string(), z.unknown()).optional(),
  priority: z.number().int().optional(),
});

type CreateItemForm = z.infer<typeof createItemSchema>;

interface CreateItemDialogProps {
  libraryId: string;
  onClose: () => void;
}

export function CreateItemDialog({ libraryId, onClose }: CreateItemDialogProps) {
  const mutation = useCreateLibraryItemMutation(libraryId);
  const { register, handleSubmit, formState: { errors }, reset } = useForm<CreateItemForm>({
    resolver: zodResolver(createItemSchema),
    defaultValues: {
      type: 'Feature',
      displayOrder: 0,
    },
  });

  const onSubmit = async (data: CreateItemForm) => {
    mutation.mutate(data, {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Create Library Item</h2>

        {mutation.error && (
          <ValidationErrorBanner messages={[String(mutation.error)]} />
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Type</label>
            <select
              {...register('type')}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="Feature">Feature</option>
              <option value="Flow">Flow</option>
              <option value="Template">Template</option>
              <option value="GenerationRule">Generation Rule</option>
            </select>
            {errors.type && <p className="text-red-500 text-sm">{errors.type.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input
              {...register('name')}
              type="text"
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="Item name"
            />
            {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              {...register('description')}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="Item description"
              rows={3}
            />
            {errors.description && <p className="text-red-500 text-sm">{errors.description.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Display Order</label>
            <input
              {...register('displayOrder', { valueAsNumber: true })}
              type="number"
              className="w-full px-3 py-2 border rounded-lg"
            />
            {errors.displayOrder && <p className="text-red-500 text-sm">{errors.displayOrder.message}</p>}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              {mutation.isPending ? 'Creating...' : 'Create'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
