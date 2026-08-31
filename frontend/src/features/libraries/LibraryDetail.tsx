import { useState } from 'react';
import type { LibraryResponse } from '@/types/libraries';
import { LoadingState, EmptyState } from '@/components/states';
import { LibraryItemTree } from './LibraryItemTree';
import { CreateItemDialog } from './dialogs/CreateItemDialog';
import { useLibraryRootItems } from './queries';

interface LibraryDetailProps {
  library: LibraryResponse;
  isOwner: boolean;
  canWrite: boolean;
}

export function LibraryDetail({ library, canWrite }: LibraryDetailProps) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const { data: items, isLoading } = useLibraryRootItems(library.id);

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{library.name}</h1>
          {library.description && (
            <p className="text-gray-600">{library.description}</p>
          )}
          <p className="text-sm text-gray-500 mt-2">
            Scope: <span className="capitalize font-semibold">{library.scope}</span>
          </p>
        </div>
        {canWrite && (
          <button
            onClick={() => setShowCreateDialog(true)}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium"
          >
            Create Item
          </button>
        )}
      </div>

      {isLoading ? (
        <LoadingState />
      ) : items && items.length > 0 ? (
        <LibraryItemTree
          libraryId={library.id}
          items={items}
          canWrite={canWrite}
        />
      ) : (
        <EmptyState
          title="No items"
          description="This library is empty. Create the first item to get started."
        />
      )}

      {showCreateDialog && (
        <CreateItemDialog
          libraryId={library.id}
          onClose={() => setShowCreateDialog(false)}
        />
      )}
    </div>
  );
}
