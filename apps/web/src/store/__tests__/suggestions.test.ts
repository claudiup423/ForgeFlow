/**
 * Suggestions tests — validates that applySuggestion actually modifies the level.
 */

import { useStore } from '../index';
import type { StoreState } from '../types';
import type { SuggestionPlan } from '@forgeflow/schemas';

const getState = (): StoreState => useStore.getState();

function resetStore() {
  useStore.setState({
    selectedIds: [],
    selectionType: null,
    isMultiSelect: false,
    hoveredId: null,
    currentStep: 'layout',
    activeTool: 'select',
    gridSize: 32,
    snapToGrid: true,
    showGrid: true,
    showLabels: true,
    showRoutes: true,
    isPanning: false,
    zoom: 1,
    panOffset: { x: 0, y: 0 },
    activeBiomeBrush: null,
    biomeBrushSize: 1,
    validationLoading: false,
    suggestionsLoading: false,
    zones: {},
    pois: {},
    routes: {},
    biomes: {},
    validationReport: null,
    validationChecks: [],
    isValidating: false,
    validationError: null,
    suggestionPlan: null,
    suggestions: {},
    isLoadingSuggestions: false,
    suggestionsError: null,
    past: [],
    future: [],
    canUndo: false,
    canRedo: false,
    clipboard: null,
  });
}

beforeEach(() => {
  resetStore();
});

describe('Suggestion Apply', () => {
  test('add_zone suggestion creates a new zone', () => {
    const plan: SuggestionPlan = {
      levelId: 'level-1',
      versionId: 'v-1',
      timestamp: new Date().toISOString(),
      summary: 'Test plan',
      actions: [
        {
          id: 'sug-1',
          type: 'add_zone',
          priority: 'high',
          description: 'Add a safe zone',
          reasoning: 'Players need a resting area',
          payload: {
            actionType: 'add_zone',
            zoneType: 'safe',
            position: { x: 100, y: 100 },
            dimensions: { width: 200, height: 200 },
            label: 'Rest Area',
          },
        },
      ],
    };

    getState().setSuggestionPlan(plan);
    expect(getState().suggestions['sug-1'].status).toBe('pending');
    expect(Object.keys(getState().zones)).toHaveLength(0);

    getState().applySuggestion('sug-1');

    expect(getState().suggestions['sug-1'].status).toBe('applied');
    const allZones = Object.values(getState().zones);
    expect(allZones).toHaveLength(1);
    expect(allZones[0].label).toBe('Rest Area');
    expect(allZones[0].type).toBe('safe');
    expect(allZones[0].position).toEqual({ x: 100, y: 100 });
  });

  test('move_poi suggestion moves an existing POI', () => {
    const poi = getState().addPOI({
      type: 'enemy_spawn',
      label: 'Enemy',
      position: { x: 50, y: 50 },
    });

    const plan: SuggestionPlan = {
      levelId: 'level-1',
      versionId: 'v-1',
      timestamp: new Date().toISOString(),
      summary: 'Rebalance',
      actions: [
        {
          id: 'sug-move',
          type: 'move_poi',
          priority: 'medium',
          description: 'Move enemy away from spawn',
          reasoning: 'Too close to player spawn',
          payload: {
            actionType: 'move_poi',
            poiId: poi.id,
            fromPosition: { x: 50, y: 50 },
            toPosition: { x: 300, y: 300 },
          },
        },
      ],
    };

    getState().setSuggestionPlan(plan);
    getState().applySuggestion('sug-move');

    expect(getState().pois[poi.id].position).toEqual({ x: 300, y: 300 });
    expect(getState().suggestions['sug-move'].status).toBe('applied');
  });

  test('remove_enemy suggestion removes a POI', () => {
    const poi = getState().addPOI({
      type: 'enemy_spawn',
      label: 'Extra Enemy',
      position: { x: 50, y: 50 },
    });

    const plan: SuggestionPlan = {
      levelId: 'level-1',
      versionId: 'v-1',
      timestamp: new Date().toISOString(),
      summary: 'Reduce enemy density',
      actions: [
        {
          id: 'sug-rm',
          type: 'remove_enemy',
          priority: 'high',
          description: 'Remove excess enemy',
          reasoning: 'Too many enemies in this area',
          payload: {
            actionType: 'remove_enemy',
            poiId: poi.id,
            reason: 'Over-crowded',
          },
        },
      ],
    };

    getState().setSuggestionPlan(plan);
    getState().applySuggestion('sug-rm');

    expect(getState().pois[poi.id]).toBeUndefined();
    expect(getState().suggestions['sug-rm'].status).toBe('applied');
  });

  test('applySuggestion pushes undo snapshot', () => {
    const plan: SuggestionPlan = {
      levelId: 'level-1',
      versionId: 'v-1',
      timestamp: new Date().toISOString(),
      summary: 'Test',
      actions: [
        {
          id: 'sug-undo',
          type: 'add_zone',
          priority: 'low',
          description: 'Add zone',
          reasoning: 'Test undo',
          payload: {
            actionType: 'add_zone',
            zoneType: 'combat',
            position: { x: 0, y: 0 },
            dimensions: { width: 100, height: 100 },
            label: 'Undoable',
          },
        },
      ],
    };

    getState().setSuggestionPlan(plan);
    getState().applySuggestion('sug-undo');

    expect(getState().canUndo).toBe(true);
    expect(Object.keys(getState().zones)).toHaveLength(1);

    getState().undo();
    expect(Object.keys(getState().zones)).toHaveLength(0);
  });

  test('applySuggestion on already applied is a no-op', () => {
    const plan: SuggestionPlan = {
      levelId: 'level-1',
      versionId: 'v-1',
      timestamp: new Date().toISOString(),
      summary: 'Test',
      actions: [
        {
          id: 'sug-noop',
          type: 'add_zone',
          priority: 'low',
          description: 'Add zone',
          reasoning: 'Test',
          payload: {
            actionType: 'add_zone',
            zoneType: 'combat',
            position: { x: 0, y: 0 },
            dimensions: { width: 100, height: 100 },
            label: 'Test',
          },
        },
      ],
    };

    getState().setSuggestionPlan(plan);
    getState().applySuggestion('sug-noop');
    getState().applySuggestion('sug-noop'); // second call — no-op

    expect(Object.keys(getState().zones)).toHaveLength(1); // still just 1
  });
});
