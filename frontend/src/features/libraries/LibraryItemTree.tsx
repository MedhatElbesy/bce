import type { LibraryItemResponse } from '@/types/library-items';
import { LibraryItemNode } from './LibraryItemNode';

interface LibraryItemTreeProps {
  libraryId: string;
  items: LibraryItemResponse[];
  canWrite: boolean;
  level?: number;
}

export function LibraryItemTree({ libraryId, items, canWrite, level = 0 }: LibraryItemTreeProps) {
  return (
    <div className={level > 0 ? 'ml-6 mt-2 space-y-1' : 'space-y-1'}>
      {items.map((item) => (
        <LibraryItemNode
          key={item.id}
          libraryId={libraryId}
          item={item}
          canWrite={canWrite}
        />
      ))}
    </div>
  );
}
