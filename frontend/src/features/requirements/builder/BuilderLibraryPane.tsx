import { LoadingState } from '@/components/states';
import type { LibraryResponse } from '@/types/libraries';
import type { LibraryItemResponse } from '@/types/library-items';
import { useLibraryRootItems } from '@/features/libraries/queries';
import { BuilderLibraryNode } from './BuilderLibraryNode';
import type { BuilderSelectionState, SelectionState } from './useBuilderSelection';
import { getSelectionState } from './useBuilderSelection';

interface BuilderLibraryPaneProps {
  libraries: LibraryResponse[];
  selectionState: BuilderSelectionState;
  onSelectParent: (nodeId: string, item: LibraryItemResponse) => void;
  onDeselectChild: (nodeId: string) => void;
  onReselectChild: (nodeId: string, item?: LibraryItemResponse) => void;
  selectableTypes: string[];
  onSelectAC?: (itemId: string, acId: string) => void;
  onDeselectAC?: (itemId: string, acId: string) => void;
}

export function BuilderLibraryPane({
  libraries,
  selectionState,
  onSelectParent,
  onDeselectChild,
  onReselectChild,
  selectableTypes,
  onSelectAC,
  onDeselectAC,
}: BuilderLibraryPaneProps) {
  if (libraries.length === 0) {
    return (
      <div className="flex flex-col h-full bg-[var(--color-card)] rounded-lg border border-[var(--color-border)] p-4">
        <p className="text-sm text-[var(--color-muted-foreground)]">No libraries available</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--color-card)] rounded-lg border border-[var(--color-border)]">
      <div className="flex-1 overflow-y-auto p-3">
        <div className="space-y-4">
          {libraries.map((lib) => (
            <LibraryView
              key={lib.id}
              library={lib}
              selectionState={selectionState}
              onSelectParent={onSelectParent}
              onDeselectChild={onDeselectChild}
              onReselectChild={onReselectChild}
              selectableTypes={selectableTypes}
              onSelectAC={onSelectAC}
              onDeselectAC={onDeselectAC}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function LibraryView({
  library,
  selectionState,
  onSelectParent,
  onDeselectChild,
  onReselectChild,
  selectableTypes,
  onSelectAC,
  onDeselectAC,
}: {
  library: LibraryResponse;
  selectionState: BuilderSelectionState;
  onSelectParent: (nodeId: string, item: LibraryItemResponse) => void;
  onDeselectChild: (nodeId: string) => void;
  onReselectChild: (nodeId: string) => void;
  selectableTypes: string[];
  onSelectAC?: (itemId: string, acId: string) => void;
  onDeselectAC?: (itemId: string, acId: string) => void;
}) {
  const { data: roots = [], isLoading, error } = useLibraryRootItems(library.id);

  if (isLoading) return <LoadingState rows={3} />;
  if (error) return <p className="text-xs text-[var(--color-destructive)]">Error loading {library.scope}</p>;
  if (roots.length === 0) return <p className="text-xs text-[var(--color-muted-foreground)]">{library.scope} library empty</p>;

  const getNodeState = (nodeId: string, descendants: string[]): SelectionState => {
    return getSelectionState(nodeId, selectionState.selectedNodeIds, selectionState.excludedNodeIds, descendants);
  };

  return (
    <div>
      <h4 className="text-xs font-medium mb-2 text-[var(--color-muted-foreground)]">{library.scope}</h4>
      <div className="space-y-1 ml-1">
        {roots.map((item) => (
          <BuilderLibraryNode
            key={item.id}
            libraryId={library.id}
            item={item}
            selectionState={getNodeState(item.id, [])}
            onSelectParent={onSelectParent}
            onDeselectChild={onDeselectChild}
            onReselectChild={onReselectChild}
            selectableTypes={selectableTypes}
            selectedAcceptanceCriteriaIds={selectionState.selectedAcceptanceCriteriaIds[item.id] || new Set()}
            onSelectAC={onSelectAC}
            onDeselectAC={onDeselectAC}
          />
        ))}
      </div>
    </div>
  );
}
