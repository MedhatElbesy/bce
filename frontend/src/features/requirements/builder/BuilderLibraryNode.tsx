import { useState } from 'react';
import { ChevronRight, ChevronDown, FileText } from 'lucide-react';
import type { LibraryItemResponse } from '@/types/library-items';
import { LoadingState } from '@/components/states';
import { useLibraryItemChildren } from '@/features/libraries/queries';
import { LibraryItemType } from '@/types/library-items';
import type { SelectionState } from './useBuilderSelection';

interface BuilderLibraryNodeProps {
  libraryId: string;
  item: LibraryItemResponse;
  selectionState: SelectionState;
  onSelectParent: (nodeId: string, item: LibraryItemResponse) => void;
  onDeselectChild: (nodeId: string) => void;
  onReselectChild: (nodeId: string, item?: LibraryItemResponse) => void;
  selectableTypes: string[];
  level?: number;
  selectedAcceptanceCriteriaIds?: Set<string>;
  onSelectAC?: (itemId: string, acId: string) => void;
  onDeselectAC?: (itemId: string, acId: string) => void;
}

const TYPE_BADGES: Record<string, string> = {
  [LibraryItemType.FEATURE]: 'bg-blue-100 text-blue-700',
  [LibraryItemType.FLOW]: 'bg-green-100 text-green-700',
  [LibraryItemType.TEMPLATE]: 'bg-purple-100 text-purple-700',
  [LibraryItemType.GENERATION_RULE]: 'bg-orange-100 text-orange-700',
};

export function BuilderLibraryNode({
  libraryId,
  item,
  selectionState,
  onSelectParent,
  onDeselectChild,
  onReselectChild,
  selectableTypes,
  level = 0,
  selectedAcceptanceCriteriaIds = new Set(),
  onSelectAC,
  onDeselectAC,
}: BuilderLibraryNodeProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { data: children = [], isLoading } = useLibraryItemChildren(libraryId, item.id);

  // Extract AC from content if present
  const acceptanceCriteria = (item.content as any)?.acceptanceCriteria || [];
  const structuredAC = Array.isArray(acceptanceCriteria) && acceptanceCriteria.length > 0
    ? acceptanceCriteria
    : [];

  const hasChildren = children.length > 0 || structuredAC.length > 0;
  const isSelectable = selectableTypes.includes(item.type);
  const archivedClass = item.status === 'archived' ? 'opacity-60' : '';
  const badgeClass = TYPE_BADGES[item.type] || 'bg-gray-100 text-gray-700';

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.target.checked) {
      if (selectionState === 'unselected') {
        onSelectParent(item.id, item);
      } else if (selectionState === 'partial') {
        onReselectChild(item.id, item);
      }
    } else {
      if (selectionState === 'selected' || selectionState === 'partial') {
        onDeselectChild(item.id);
      }
    }
  };

  const renderCheckbox = () => {
    if (selectionState === 'selected') {
      return (
        <input
          type="checkbox"
          checked={true}
          onChange={handleCheckboxChange}
          className="shrink-0 cursor-pointer"
          aria-label={`Deselect ${item.name}`}
        />
      );
    } else if (selectionState === 'partial') {
      return (
        <input
          type="checkbox"
          checked={true}
          onChange={handleCheckboxChange}
          ref={(input) => {
            if (input) input.indeterminate = true;
          }}
          className="shrink-0 cursor-pointer"
          aria-label={`Deselect ${item.name} (partial)`}
        />
      );
    } else {
      return (
        <input
          type="checkbox"
          checked={false}
          onChange={handleCheckboxChange}
          className="shrink-0 cursor-pointer"
          aria-label={`Select ${item.name}`}
        />
      );
    }
  };

  return (
    <div className={level > 0 ? 'ml-4' : ''}>
      <div
        className={`
          flex items-center gap-2 p-2 rounded transition-colors
          ${isSelectable ? 'cursor-pointer hover:bg-[var(--color-accent)]' : ''}
          ${selectionState === 'selected' && isSelectable ? 'bg-[var(--color-accent)]' : ''}
          ${archivedClass}
        `}
      >
        {/* Expand/collapse chevron */}
        {hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="p-0 shrink-0"
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        ) : (
          <div className="w-4 shrink-0" />
        )}

        {/* Selection checkbox for selectable items */}
        {isSelectable && renderCheckbox()}

        {/* Item content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 shrink-0" />
            <span className={`px-2 py-1 rounded text-xs font-medium shrink-0 ${badgeClass}`}>
              {item.type}
            </span>
            <span className="text-sm font-medium truncate">{item.name}</span>
          </div>
          {item.description && (
            <p className="text-xs text-[var(--color-muted-foreground)] mt-1 truncate">{item.description}</p>
          )}
        </div>
      </div>

      {/* Children */}
      {isExpanded && hasChildren && (
        <>
          {isLoading ? (
            <div className="ml-6 mt-2">
              <LoadingState rows={2} />
            </div>
          ) : (
            <div className="space-y-0">
              {/* Tree children */}
              {children.map((child) => (
                <BuilderLibraryNode
                  key={child.id}
                  libraryId={libraryId}
                  item={child}
                  selectionState={selectionState}
                  onSelectParent={onSelectParent}
                  onDeselectChild={onDeselectChild}
                  onReselectChild={onReselectChild}
                  selectableTypes={selectableTypes}
                  level={level + 1}
                  selectedAcceptanceCriteriaIds={selectedAcceptanceCriteriaIds}
                  onSelectAC={onSelectAC}
                  onDeselectAC={onDeselectAC}
                />
              ))}

              {/* Acceptance Criteria as leaf nodes */}
              {structuredAC.map((ac: any, index: number) => {
                const acId = ac.id || `ac-${index}`;
                const isSelected = selectedAcceptanceCriteriaIds.has(acId);

                return (
                  <div key={acId} className="ml-4">
                    <div
                      className={`
                        flex items-center gap-2 p-2 rounded transition-colors
                        ${isSelected ? 'bg-[var(--color-accent)]' : ''}
                      `}
                    >
                      {/* No expand chevron for leaf nodes */}
                      <div className="w-4 shrink-0" />

                      {/* AC checkbox */}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          if (e.target.checked && onSelectAC) {
                            onSelectAC(item.id, acId);
                          } else if (!e.target.checked && onDeselectAC) {
                            onDeselectAC(item.id, acId);
                          }
                        }}
                        className="shrink-0 cursor-pointer"
                        aria-label={`${isSelected ? 'Deselect' : 'Select'} ${ac.text || ac}`}
                      />

                      {/* AC content */}
                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-[var(--color-foreground)] truncate">
                          {ac.text || ac}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
