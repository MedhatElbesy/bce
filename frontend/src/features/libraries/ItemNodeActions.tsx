import { useState } from 'react';
import { Edit2, Move, Archive, Check } from 'lucide-react';
import type { LibraryItemResponse } from '@/types/library-items';
import { useArchiveLibraryItemMutation, usePublishLibraryItemMutation } from './queries';
import { EditItemDialog } from './dialogs/EditItemDialog';
import { MoveItemDialog } from './dialogs/MoveItemDialog';

interface ItemNodeActionsProps {
  libraryId: string;
  item: LibraryItemResponse;
}

export function ItemNodeActions({ libraryId, item }: ItemNodeActionsProps) {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const archiveMutation = useArchiveLibraryItemMutation(libraryId, item.id);
  const publishMutation = usePublishLibraryItemMutation(libraryId, item.id);

  const handleArchive = async () => {
    if (confirm(`Archive "${item.name}"?`)) {
      archiveMutation.mutate();
    }
  };

  const handlePublish = async () => {
    publishMutation.mutate();
  };

  const isArchived = item.status === 'archived';
  const isPublished = item.status === 'published';

  return (
    <>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => setShowEditDialog(true)}
          className="p-1 hover:bg-gray-200 rounded"
          title="Edit"
        >
          <Edit2 className="w-4 h-4" />
        </button>

        <button
          onClick={() => setShowMoveDialog(true)}
          className="p-1 hover:bg-gray-200 rounded"
          title="Move"
        >
          <Move className="w-4 h-4" />
        </button>

        {!isPublished && (
          <button
            onClick={handlePublish}
            className="p-1 hover:bg-gray-200 rounded"
            title="Publish"
            disabled={publishMutation.isPending}
          >
            <Check className="w-4 h-4" />
          </button>
        )}

        {!isArchived && (
          <button
            onClick={handleArchive}
            className="p-1 hover:bg-gray-200 rounded"
            title="Archive"
            disabled={archiveMutation.isPending}
          >
            <Archive className="w-4 h-4" />
          </button>
        )}
      </div>

      {showEditDialog && (
        <EditItemDialog
          libraryId={libraryId}
          item={item}
          onClose={() => setShowEditDialog(false)}
        />
      )}

      {showMoveDialog && (
        <MoveItemDialog
          libraryId={libraryId}
          item={item}
          onClose={() => setShowMoveDialog(false)}
        />
      )}
    </>
  );
}
