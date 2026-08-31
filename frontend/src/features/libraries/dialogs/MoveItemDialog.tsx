import { useState } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { useMoveLibraryItemMutation, useLibraryRootItems, useLibraryItemChildren } from '../queries';
import type { LibraryItemResponse } from '@/types/library-items';
import { ValidationErrorBanner, LoadingState } from '@/components/states';

interface MoveItemDialogProps {
  libraryId: string;
  item: LibraryItemResponse;
  onClose: () => void;
}

export function MoveItemDialog({ libraryId, item, onClose }: MoveItemDialogProps) {
  const [selectedParentId, setSelectedParentId] = useState<string | null>(item.parentId || null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  const mutation = useMoveLibraryItemMutation(libraryId, item.id);
  const { data: rootItems, isLoading: rootLoading } = useLibraryRootItems(libraryId);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(
      { parentId: selectedParentId },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  const toggleNode = (itemId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedNodes(newExpanded);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Move Item</h2>
        <p className="text-sm text-gray-600 mb-4">Current item: <strong>{item.name}</strong></p>

        {mutation.error && (
          <ValidationErrorBanner messages={[String(mutation.error)]} />
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Select Parent</label>

            <div className="border rounded-lg p-3 max-h-64 overflow-y-auto space-y-1">
              <label className="flex items-center p-2 hover:bg-gray-100 rounded cursor-pointer">
                <input
                  type="radio"
                  name="parent"
                  value=""
                  checked={selectedParentId === null}
                  onChange={() => setSelectedParentId(null)}
                  className="mr-2"
                />
                <span className="text-sm">Root Level</span>
              </label>

              {rootLoading ? (
                <LoadingState />
              ) : (
                rootItems?.map((rootItem) => (
                  <ParentTreeNode
                    key={rootItem.id}
                    libraryId={libraryId}
                    item={rootItem}
                    selectedParentId={selectedParentId}
                    onSelect={setSelectedParentId}
                    expandedNodes={expandedNodes}
                    onToggle={toggleNode}
                    currentItemId={item.id}
                  />
                ))
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              {mutation.isPending ? 'Moving...' : 'Move'}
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

function ParentTreeNode({
  libraryId,
  item,
  selectedParentId,
  onSelect,
  expandedNodes,
  onToggle,
  currentItemId,
}: {
  libraryId: string;
  item: LibraryItemResponse;
  selectedParentId: string | null;
  onSelect: (id: string | null) => void;
  expandedNodes: Set<string>;
  onToggle: (id: string) => void;
  currentItemId: string;
}) {
  const { data: children } = useLibraryItemChildren(libraryId, item.id);
  const isExpanded = expandedNodes.has(item.id);
  const hasChildren = (children?.length ?? 0) > 0;
  const isCurrent = item.id === currentItemId;

  return (
    <div>
      <div className="flex items-center gap-1 p-2 hover:bg-gray-100 rounded">
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(item.id)}
            className="p-0"
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        ) : (
          <div className="w-4" />
        )}

        <label className="flex-1 flex items-center cursor-pointer">
          <input
            type="radio"
            name="parent"
            value={item.id}
            checked={selectedParentId === item.id}
            onChange={() => onSelect(item.id)}
            disabled={isCurrent}
            className="mr-2"
          />
          <span className={`text-sm ${isCurrent ? 'opacity-50' : ''}`}>
            {item.name}
            {isCurrent && <span className="ml-2 text-xs text-gray-500">(current item)</span>}
          </span>
        </label>
      </div>

      {isExpanded && hasChildren && (
        <div className="ml-4">
          {children?.map((child) => (
            <ParentTreeNode
              key={child.id}
              libraryId={libraryId}
              item={child}
              selectedParentId={selectedParentId}
              onSelect={onSelect}
              expandedNodes={expandedNodes}
              onToggle={onToggle}
              currentItemId={currentItemId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
