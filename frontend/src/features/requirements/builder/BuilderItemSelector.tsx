import { LoadingState } from '@/components/states';
import type { LibraryItemResponse } from '@/types/library-items';
import type { LibraryResponse } from '@/types/libraries';
import { useLibraryRootItems } from '@/features/libraries/queries';

interface BuilderItemSelectorProps {
  libraries: LibraryResponse[];
  itemType: string;
  selected: LibraryItemResponse | null;
  onSelect: (item: LibraryItemResponse) => void;
}

export function BuilderItemSelector({
  libraries,
  itemType,
  selected,
  onSelect,
}: BuilderItemSelectorProps) {
  return (
    <div className="space-y-2">
      {libraries.map((lib) => (
        <LibraryItems
          key={lib.id}
          libraryId={lib.id}
          libraryName={lib.name}
          itemType={itemType}
          selected={selected}
          onSelect={onSelect}
        />
      ))}
      {selected === null && (
        <p className="text-xs text-[var(--color-muted-foreground)]">Not selected</p>
      )}
    </div>
  );
}

function LibraryItems({
  libraryId,
  libraryName,
  itemType,
  selected,
  onSelect,
}: {
  libraryId: string;
  libraryName: string;
  itemType: string;
  selected: LibraryItemResponse | null;
  onSelect: (item: LibraryItemResponse) => void;
}) {
  const { data: roots = [], isLoading } = useLibraryRootItems(libraryId);

  if (isLoading) return <LoadingState rows={1} />;

  const itemsOfType = findItemsOfType(roots, itemType);
  if (itemsOfType.length === 0) return null;

  return (
    <div className="space-y-1">
      {itemsOfType.map((item) => (
        <div
          key={item.id}
          onClick={() => onSelect(item)}
          className={`
            p-2 rounded cursor-pointer transition-colors text-xs
            ${
              selected?.id === item.id
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                : 'bg-[var(--color-muted)] hover:bg-[var(--color-accent)]'
            }
          `}
        >
          <div className="font-medium truncate">{item.name}</div>
          <div className="text-xs opacity-75">{libraryName}</div>
        </div>
      ))}
    </div>
  );
}

function findItemsOfType(items: LibraryItemResponse[], type: string): LibraryItemResponse[] {
  const result: LibraryItemResponse[] = [];
  for (const item of items) {
    if (item.type === type) {
      result.push(item);
    }
  }
  return result;
}
