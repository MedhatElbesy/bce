import { useReducer } from 'react';

export type SelectionState = 'selected' | 'partial' | 'unselected';

export interface SelectionNode {
  nodeId: string;
  state: SelectionState;
  children: SelectionNode[];
}

export interface BuilderSelectionState {
  selectedNodeIds: Set<string>;
  excludedNodeIds: Set<string>;
  selectedAcceptanceCriteriaIds: Record<string, Set<string>>;
}

interface SelectParentAction {
  type: 'SELECT_PARENT';
  nodeId: string;
  descendantIds: string[];
}

interface DeselectParentAction {
  type: 'DESELECT_PARENT';
  nodeId: string;
  descendantIds: string[];
}

interface DeselectChildAction {
  type: 'DESELECT_CHILD';
  nodeId: string;
}

interface ReselectChildAction {
  type: 'RESELECT_CHILD';
  nodeId: string;
}

interface DeselectACAction {
  type: 'DESELECT_AC';
  libraryItemId: string;
  acId: string;
}

interface SelectACAction {
  type: 'SELECT_AC';
  libraryItemId: string;
  acId: string;
}

interface ResetAction {
  type: 'RESET';
}

type BuilderSelectionAction =
  | SelectParentAction
  | DeselectParentAction
  | DeselectChildAction
  | ReselectChildAction
  | DeselectACAction
  | SelectACAction
  | ResetAction;

function reducer(
  state: BuilderSelectionState,
  action: BuilderSelectionAction,
): BuilderSelectionState {
  switch (action.type) {
    case 'SELECT_PARENT': {
      const newSelected = new Set(state.selectedNodeIds);
      const newExcluded = new Set(state.excludedNodeIds);
      newSelected.add(action.nodeId);
      action.descendantIds.forEach((id) => {
        newSelected.add(id);
        newExcluded.delete(id);
      });
      return {
        ...state,
        selectedNodeIds: newSelected,
        excludedNodeIds: newExcluded,
      };
    }

    case 'DESELECT_PARENT': {
      const newSelected = new Set(state.selectedNodeIds);
      newSelected.delete(action.nodeId);
      action.descendantIds.forEach((id) => newSelected.delete(id));
      return {
        ...state,
        selectedNodeIds: newSelected,
      };
    }

    case 'DESELECT_CHILD': {
      const newSelected = new Set(state.selectedNodeIds);
      const newExcluded = new Set(state.excludedNodeIds);
      newSelected.delete(action.nodeId);
      newExcluded.add(action.nodeId);
      return {
        ...state,
        selectedNodeIds: newSelected,
        excludedNodeIds: newExcluded,
      };
    }

    case 'RESELECT_CHILD': {
      const newSelected = new Set(state.selectedNodeIds);
      const newExcluded = new Set(state.excludedNodeIds);
      newSelected.add(action.nodeId);
      newExcluded.delete(action.nodeId);
      return {
        ...state,
        selectedNodeIds: newSelected,
        excludedNodeIds: newExcluded,
      };
    }

    case 'SELECT_AC': {
      const newAcIds = {
        ...state.selectedAcceptanceCriteriaIds,
      };
      if (!newAcIds[action.libraryItemId]) {
        newAcIds[action.libraryItemId] = new Set();
      }
      const itemAcSet = new Set(newAcIds[action.libraryItemId]);
      itemAcSet.add(action.acId);
      newAcIds[action.libraryItemId] = itemAcSet;
      return {
        ...state,
        selectedAcceptanceCriteriaIds: newAcIds,
      };
    }

    case 'DESELECT_AC': {
      const newAcIds = {
        ...state.selectedAcceptanceCriteriaIds,
      };
      if (newAcIds[action.libraryItemId]) {
        const itemAcSet = new Set(newAcIds[action.libraryItemId]);
        itemAcSet.delete(action.acId);
        newAcIds[action.libraryItemId] = itemAcSet;
      }
      return {
        ...state,
        selectedAcceptanceCriteriaIds: newAcIds,
      };
    }

    case 'RESET': {
      return {
        selectedNodeIds: new Set(),
        excludedNodeIds: new Set(),
        selectedAcceptanceCriteriaIds: {},
      };
    }

    default:
      return state;
  }
}

interface UseBuilderSelectionReturn {
  state: BuilderSelectionState;
  selectParent: (nodeId: string, descendantIds: string[]) => void;
  deselectParent: (nodeId: string, descendantIds: string[]) => void;
  deselectChild: (nodeId: string) => void;
  reselectChild: (nodeId: string) => void;
  selectAC: (libraryItemId: string, acId: string) => void;
  deselectAC: (libraryItemId: string, acId: string) => void;
  reset: () => void;
}

export function useBuilderSelection(): UseBuilderSelectionReturn {
  const [state, dispatch] = useReducer(reducer, {
    selectedNodeIds: new Set<string>(),
    excludedNodeIds: new Set<string>(),
    selectedAcceptanceCriteriaIds: {},
  });

  const newAcIds: Record<string, Set<string>> = {};
  for (const [key, value] of Object.entries(state.selectedAcceptanceCriteriaIds)) {
    const setVal = value as Set<string>;
    newAcIds[key] = new Set(setVal);
  }

  return {
    state: {
      selectedNodeIds: new Set(state.selectedNodeIds),
      excludedNodeIds: new Set(state.excludedNodeIds),
      selectedAcceptanceCriteriaIds: newAcIds,
    },
    selectParent: (nodeId: string, descendantIds: string[]) =>
      dispatch({ type: 'SELECT_PARENT', nodeId, descendantIds }),
    deselectParent: (nodeId: string, descendantIds: string[]) =>
      dispatch({ type: 'DESELECT_PARENT', nodeId, descendantIds }),
    deselectChild: (nodeId: string) =>
      dispatch({ type: 'DESELECT_CHILD', nodeId }),
    reselectChild: (nodeId: string) =>
      dispatch({ type: 'RESELECT_CHILD', nodeId }),
    selectAC: (libraryItemId: string, acId: string) =>
      dispatch({ type: 'SELECT_AC', libraryItemId, acId }),
    deselectAC: (libraryItemId: string, acId: string) =>
      dispatch({ type: 'DESELECT_AC', libraryItemId, acId }),
    reset: () => dispatch({ type: 'RESET' }),
  };
}

export function getSelectionState(
  nodeId: string,
  selectedIds: Set<string>,
  excludedIds: Set<string>,
  descendantIds: string[],
): SelectionState {
  const isSelected = selectedIds.has(nodeId);
  const isExcluded = excludedIds.has(nodeId);

  if (isExcluded) return 'unselected';
  if (!isSelected) return 'unselected';

  const selectedDescendants = descendantIds.filter((id) => selectedIds.has(id));
  const excludedDescendants = descendantIds.filter((id) => excludedIds.has(id));

  if (excludedDescendants.length > 0) return 'partial';
  if (selectedDescendants.length === descendantIds.length) return 'selected';
  if (selectedDescendants.length > 0) return 'partial';

  return 'selected';
}
