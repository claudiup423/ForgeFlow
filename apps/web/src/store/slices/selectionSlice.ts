import type { SelectionType } from '@forgeflow/schemas';
import type { SelectionSlice, SliceCreator } from '../types';

export const createSelectionSlice: SliceCreator<SelectionSlice> = (set) => ({
  // ---- State ----
  selectedIds: [],
  selectionType: null,
  isMultiSelect: false,
  hoveredId: null,

  // ---- Actions ----

  select: (id: string, type: SelectionType) =>
    set((state) => {
      // If multi-select is active and the type matches, add to selection.
      if (state.isMultiSelect && state.selectionType === type) {
        const alreadySelected = state.selectedIds.includes(id);
        return {
          selectedIds: alreadySelected
            ? state.selectedIds.filter((sid) => sid !== id)
            : [...state.selectedIds, id],
        };
      }
      // Otherwise replace selection entirely.
      return {
        selectedIds: [id],
        selectionType: type,
      };
    }),

  addToSelection: (id: string) =>
    set((state) => {
      if (state.selectedIds.includes(id)) return state;
      return { selectedIds: [...state.selectedIds, id] };
    }),

  removeFromSelection: (id: string) =>
    set((state) => {
      const next = state.selectedIds.filter((sid) => sid !== id);
      return {
        selectedIds: next,
        selectionType: next.length === 0 ? null : state.selectionType,
      };
    }),

  clearSelection: () =>
    set(() => ({
      selectedIds: [],
      selectionType: null,
    })),

  setHovered: (id: string | null) => set(() => ({ hoveredId: id })),

  toggleMultiSelect: (enabled: boolean) =>
    set(() => ({ isMultiSelect: enabled })),
});
