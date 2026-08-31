import { useState } from 'react';
import { ChevronRight, ChevronDown, Archive, FileText } from 'lucide-react';
import type { LibraryItemResponse } from '@/types/library-items';
import { LoadingState } from '@/components/states';
import { useLibraryItemChildren } from './queries';
import { ItemNodeActions } from './ItemNodeActions';
import { LibraryItemTree } from './LibraryItemTree';

interface LibraryItemNodeProps {
  libraryId: string;
  item: LibraryItemResponse;
  canWrite: boolean;
  level?: number;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  Feature: <FileText className="w-4 h-4" />,
  Flow: <FileText className="w-4 h-4" />,
  Template: <FileText className="w-4 h-4" />,
  GenerationRule: <FileText className="w-4 h-4" />,
};

const TYPE_COLORS: Record<string, string> = {
  Feature: 'bg-blue-100 text-blue-700',
  Flow: 'bg-green-100 text-green-700',
  Template: 'bg-purple-100 text-purple-700',
  GenerationRule: 'bg-orange-100 text-orange-700',
};

export function LibraryItemNode({ libraryId, item, canWrite, level = 0 }: LibraryItemNodeProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { data: children, isLoading } = useLibraryItemChildren(libraryId, item.id);
  const hasChildren = (children?.length ?? 0) > 0;

  const itemStatusClass = item.status === 'archived' ? 'opacity-60' : '';
  const typeColor = TYPE_COLORS[item.type] || 'bg-gray-100 text-gray-700';

  return (
    <div className={level > 0 ? 'ml-6' : ''}>
      <div className={`flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 group ${itemStatusClass}`}>
        {hasChildren ? (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-0 hover:bg-gray-200 rounded"
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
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

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {TYPE_ICONS[item.type] || <FileText className="w-4 h-4" />}
            <span className={`px-2 py-1 rounded text-xs font-medium ${typeColor}`}>
              {item.type}
            </span>
            <span className="text-sm font-medium truncate">{item.name}</span>
            {item.status === 'archived' && (
              <Archive className="w-3 h-3 text-gray-500" />
            )}
          </div>
          {item.description && (
            <p className="text-xs text-gray-600 mt-1 truncate">{item.description}</p>
          )}
        </div>

        {canWrite && (
          <ItemNodeActions libraryId={libraryId} item={item} />
        )}
      </div>

      {isExpanded && hasChildren && (
        <>
          {isLoading ? (
            <div className="ml-6 mt-2">
              <LoadingState />
            </div>
          ) : (
            <LibraryItemTree
              libraryId={libraryId}
              items={children || []}
              canWrite={canWrite}
              level={level + 1}
            />
          )}
        </>
      )}
    </div>
  );
}
