import type { EditorSnapshot, UndoRedoSlice, SliceCreator } from '../types';

/** Maximum number of undo snapshots we keep in memory. */
const MAX_HISTORY = 50;

/**
 * Capture a snapshot of the four mutable entity maps from the current state.
 * We perform a shallow clone of each record so mutations to the live store
 * do not retroactively alter the snapshot.
 */
function captureSnapshot(state: {
  zones: EditorSnapshot['zones'];
  pois: EditorSnapshot['pois'];
  routes: EditorSnapshot['routes'];
  biomes: EditorSnapshot['biomes'];
  selectedIds: EditorSnapshot['selectedIds'];
  selectionType: EditorSnapshot['selectionType'];
}): EditorSnapshot {
  return {
    zones: { ...state.zones },
    pois: { ...state.pois },
    routes: { ...state.routes },
    biomes: { ...state.biomes },
    selectedIds: [...state.selectedIds],
    selectionType: state.selectionType,
  };
}

/**
 * After restoring a snapshot, prune any selectedIds that no longer exist
 * in the restored entity maps to prevent dangling selection references.
 */
function safeSelection(
  snapshot: EditorSnapshot,
): { selectedIds: string[]; selectionType: EditorSnapshot['selectionType'] } {
  const allEntityIds = new Set([
    ...Object.keys(snapshot.zones),
    ...Object.keys(snapshot.pois),
    ...Object.keys(snapshot.routes),
  ]);
  const validIds = snapshot.selectedIds.filter((id) => allEntityIds.has(id));
  return {
    selectedIds: validIds,
    selectionType: validIds.length > 0 ? snapshot.selectionType : null,
  };
}

export const createUndoRedoSlice: SliceCreator<UndoRedoSlice> = (
  set,
  get,
) => ({
  // ---- State ----
  past: [],
  future: [],
  canUndo: false,
  canRedo: false,

  // ---- Actions ----

  pushSnapshot: () =>
    set((state) => {
      const snapshot = captureSnapshot(state);
      const newPast =
        state.past.length >= MAX_HISTORY
          ? [...state.past.slice(1), snapshot]
          : [...state.past, snapshot];

      return {
        past: newPast,
        future: [], // any new mutation invalidates the redo stack
        canUndo: true,
        canRedo: false,
      };
    }),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;

      // Save the *current* state as a future snapshot before reverting.
      const currentSnapshot = captureSnapshot(state);
      const newFuture = [...state.future, currentSnapshot];

      // Pop the most recent past snapshot.
      const newPast = state.past.slice(0, -1);
      const restoreTarget = state.past[state.past.length - 1];

      const sel = safeSelection(restoreTarget);
      return {
        zones: { ...restoreTarget.zones },
        pois: { ...restoreTarget.pois },
        routes: { ...restoreTarget.routes },
        biomes: { ...restoreTarget.biomes },
        selectedIds: sel.selectedIds,
        selectionType: sel.selectionType,
        past: newPast,
        future: newFuture,
        canUndo: newPast.length > 0,
        canRedo: true,
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;

      // Save the current state onto the past stack.
      const currentSnapshot = captureSnapshot(state);
      const newPast = [...state.past, currentSnapshot];

      // Pop the most recent future snapshot.
      const newFuture = state.future.slice(0, -1);
      const restoreTarget = state.future[state.future.length - 1];

      const sel = safeSelection(restoreTarget);
      return {
        zones: { ...restoreTarget.zones },
        pois: { ...restoreTarget.pois },
        routes: { ...restoreTarget.routes },
        biomes: { ...restoreTarget.biomes },
        selectedIds: sel.selectedIds,
        selectionType: sel.selectionType,
        past: newPast,
        future: newFuture,
        canUndo: true,
        canRedo: newFuture.length > 0,
      };
    }),

  clearHistory: () =>
    set(() => ({
      past: [],
      future: [],
      canUndo: false,
      canRedo: false,
    })),
});
