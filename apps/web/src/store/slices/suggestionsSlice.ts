import type {
  SuggestionPlan,
  AddZonePayload,
  MovePOIPayload,
  RemoveEnemyPayload,
  AddCoverPayload,
  AdjustRoutePayload,
  AddPOIPayload,
} from '@forgeflow/schemas';
import type {
  SuggestionsSlice,
  SuggestionWithStatus,
  SliceCreator,
} from '../types';

export const createSuggestionsSlice: SliceCreator<SuggestionsSlice> = (
  set,
  get,
) => ({
  // ---- State ----
  suggestionPlan: null,
  suggestions: {},
  isLoadingSuggestions: false,
  suggestionsError: null,

  // ---- Actions ----

  setSuggestionPlan: (plan: SuggestionPlan) =>
    set(() => {
      const suggestions: Record<string, SuggestionWithStatus> = {};
      for (const action of plan.actions) {
        suggestions[action.id] = { action: { ...action }, status: 'pending' };
      }
      return {
        suggestionPlan: { ...plan },
        suggestions,
        isLoadingSuggestions: false,
        suggestionsError: null,
      };
    }),

  applySuggestion: (id: string) => {
    const state = get();
    const entry = state.suggestions[id];
    if (!entry || entry.status !== 'pending') return;

    const payload = entry.action.payload;

    // Push undo snapshot before applying
    state.pushSnapshot();

    // Execute the actual change based on action type
    switch (payload.actionType) {
      case 'add_zone': {
        const p = payload as AddZonePayload;
        state.addZone({
          type: p.zoneType,
          label: p.label,
          position: p.position,
          dimensions: p.dimensions,
        });
        break;
      }
      case 'move_poi': {
        const p = payload as MovePOIPayload;
        if (state.pois[p.poiId]) {
          state.updatePOI(p.poiId, { position: p.toPosition });
        }
        break;
      }
      case 'remove_enemy': {
        const p = payload as RemoveEnemyPayload;
        if (state.pois[p.poiId]) {
          state.removePOI(p.poiId);
        }
        break;
      }
      case 'add_cover': {
        const p = payload as AddCoverPayload;
        state.addPOI({
          type: 'cover',
          label: p.coverType || 'Cover',
          position: p.position,
          zoneId: state.zones[p.nearZoneId] ? p.nearZoneId : null,
        });
        break;
      }
      case 'add_poi': {
        const p = payload as AddPOIPayload;
        state.addPOI({
          type: p.poiType,
          label: p.label,
          position: p.position,
          zoneId: p.zoneId ?? null,
          properties: p.properties,
        });
        break;
      }
      case 'adjust_route': {
        const p = payload as AdjustRoutePayload;
        if (state.routes[p.routeId]) {
          state.updateRoute(p.routeId, { points: p.newPoints });
        }
        break;
      }
    }

    // Mark as applied
    set((s) => ({
      suggestions: {
        ...s.suggestions,
        [id]: { ...s.suggestions[id], status: 'applied' },
      },
    }));
  },

  rejectSuggestion: (id: string) =>
    set((state) => {
      const entry = state.suggestions[id];
      if (!entry || entry.status !== 'pending') return state;

      return {
        suggestions: {
          ...state.suggestions,
          [id]: { ...entry, status: 'rejected' },
        },
      };
    }),

  resetSuggestion: (id: string) =>
    set((state) => {
      const entry = state.suggestions[id];
      if (!entry) return state;

      return {
        suggestions: {
          ...state.suggestions,
          [id]: { ...entry, status: 'pending' },
        },
      };
    }),

  setIsLoadingSuggestions: (loading: boolean) =>
    set(() => ({
      isLoadingSuggestions: loading,
      ...(loading ? { suggestionsError: null } : {}),
    })),

  setSuggestionsError: (error: string | null) =>
    set(() => ({
      suggestionsError: error,
      isLoadingSuggestions: false,
    })),

  clearSuggestions: () =>
    set(() => ({
      suggestionPlan: null,
      suggestions: {},
      isLoadingSuggestions: false,
      suggestionsError: null,
    })),
});
