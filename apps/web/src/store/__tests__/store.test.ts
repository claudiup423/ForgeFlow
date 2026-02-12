/**
 * Store behavior tests — validates all Zustand slice CRUD operations,
 * selection management, and validation/suggestion state.
 */

import { useStore } from '../index';
import type { StoreState } from '../types';

// Helper to get a fresh store state
const getState = (): StoreState => useStore.getState();

// Helper to reset the store before each test
function resetStore() {
  useStore.setState({
    // Selection
    selectedIds: [],
    selectionType: null,
    isMultiSelect: false,
    hoveredId: null,
    // Editor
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
    // Entities
    zones: {},
    pois: {},
    routes: {},
    biomes: {},
    // Validation
    validationReport: null,
    validationChecks: [],
    isValidating: false,
    validationError: null,
    // Suggestions
    suggestionPlan: null,
    suggestions: {},
    isLoadingSuggestions: false,
    suggestionsError: null,
    // Undo/Redo
    past: [],
    future: [],
    canUndo: false,
    canRedo: false,
    // Clipboard
    clipboard: null,
  });
}

beforeEach(() => {
  resetStore();
});

// ---------------------------------------------------------------------------
// Zones CRUD
// ---------------------------------------------------------------------------

describe('Zones Slice', () => {
  test('addZone creates a zone with a UUID', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena A',
      position: { x: 100, y: 200 },
      dimensions: { width: 300, height: 200 },
    });

    expect(zone.id).toBeDefined();
    expect(zone.type).toBe('combat');
    expect(zone.label).toBe('Arena A');
    expect(zone.position).toEqual({ x: 100, y: 200 });
    expect(zone.dimensions).toEqual({ width: 300, height: 200 });
    expect(zone.rotation).toBe(0);
    expect(zone.biomeId).toBeNull();
    expect(zone.createdAt).toBeDefined();
    expect(getState().zones[zone.id]).toEqual(zone);
  });

  test('updateZone modifies zone properties', () => {
    const zone = getState().addZone({
      type: 'spawn',
      label: 'Spawn 1',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    getState().updateZone(zone.id, {
      label: 'Spawn Alpha',
      position: { x: 50, y: 50 },
    });

    const updated = getState().zones[zone.id];
    expect(updated.label).toBe('Spawn Alpha');
    expect(updated.position).toEqual({ x: 50, y: 50 });
    expect(updated.dimensions).toEqual({ width: 100, height: 100 }); // unchanged
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(
      new Date(zone.createdAt).getTime() - 1,
    );
  });

  test('removeZone deletes a zone', () => {
    const zone = getState().addZone({
      type: 'boss',
      label: 'Boss Room',
      position: { x: 0, y: 0 },
      dimensions: { width: 400, height: 400 },
    });

    expect(getState().zones[zone.id]).toBeDefined();
    getState().removeZone(zone.id);
    expect(getState().zones[zone.id]).toBeUndefined();
  });

  test('getZone retrieves a zone by ID', () => {
    const zone = getState().addZone({
      type: 'loot',
      label: 'Treasure Room',
      position: { x: 200, y: 300 },
      dimensions: { width: 150, height: 150 },
    });

    expect(getState().getZone(zone.id)).toEqual(zone);
    expect(getState().getZone('nonexistent')).toBeUndefined();
  });

  test('getZonesByType filters zones correctly', () => {
    getState().addZone({
      type: 'combat',
      label: 'Arena 1',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    getState().addZone({
      type: 'combat',
      label: 'Arena 2',
      position: { x: 200, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    getState().addZone({
      type: 'spawn',
      label: 'Spawn',
      position: { x: 400, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    expect(getState().getZonesByType('combat')).toHaveLength(2);
    expect(getState().getZonesByType('spawn')).toHaveLength(1);
    expect(getState().getZonesByType('boss')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// POIs CRUD
// ---------------------------------------------------------------------------

describe('POIs Slice', () => {
  test('addPOI creates a POI', () => {
    const poi = getState().addPOI({
      type: 'enemy_spawn',
      label: 'Goblin Spawn',
      position: { x: 150, y: 250 },
    });

    expect(poi.id).toBeDefined();
    expect(poi.type).toBe('enemy_spawn');
    expect(poi.zoneId).toBeNull();
    expect(getState().pois[poi.id]).toEqual(poi);
  });

  test('updatePOI modifies POI properties', () => {
    const poi = getState().addPOI({
      type: 'chest',
      label: 'Gold Chest',
      position: { x: 100, y: 100 },
    });

    getState().updatePOI(poi.id, {
      label: 'Diamond Chest',
      properties: { lootTable: 'rare' },
    });

    const updated = getState().pois[poi.id];
    expect(updated.label).toBe('Diamond Chest');
    expect(updated.properties.lootTable).toBe('rare');
  });

  test('removePOI deletes a POI', () => {
    const poi = getState().addPOI({
      type: 'trap',
      label: 'Spike Trap',
      position: { x: 50, y: 50 },
    });

    getState().removePOI(poi.id);
    expect(getState().pois[poi.id]).toBeUndefined();
  });

  test('getPOIsByZone filters by zone ID', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Zone A',
      position: { x: 0, y: 0 },
      dimensions: { width: 200, height: 200 },
    });

    getState().addPOI({
      type: 'enemy_spawn',
      label: 'E1',
      position: { x: 50, y: 50 },
      zoneId: zone.id,
    });
    getState().addPOI({
      type: 'enemy_spawn',
      label: 'E2',
      position: { x: 80, y: 80 },
      zoneId: zone.id,
    });
    getState().addPOI({
      type: 'chest',
      label: 'C1',
      position: { x: 300, y: 300 },
    });

    expect(getState().getPOIsByZone(zone.id)).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Routes CRUD
// ---------------------------------------------------------------------------

describe('Routes Slice', () => {
  test('addRoute creates a route with bezier points', () => {
    const route = getState().addRoute({
      label: 'Main Path',
      points: [
        { position: { x: 0, y: 0 }, controlPoint1: { x: 50, y: -30 } },
        { position: { x: 200, y: 100 }, controlPoint2: { x: 150, y: 130 } },
      ],
      sourceZoneId: 'zone-a',
      targetZoneId: 'zone-b',
      animated: true,
    });

    expect(route.id).toBeDefined();
    expect(route.points).toHaveLength(2);
    expect(route.points[0].controlPoint1).toEqual({ x: 50, y: -30 });
    expect(route.sourceZoneId).toBe('zone-a');
    expect(route.animated).toBe(true);
    expect(route.color).toBe('#FFFFFF'); // default
  });

  test('updateRoute modifies route properties', () => {
    const route = getState().addRoute({
      label: 'Path 1',
      points: [{ position: { x: 0, y: 0 } }],
    });

    getState().updateRoute(route.id, {
      label: 'Updated Path',
      color: '#06B6D4',
    });

    const updated = getState().routes[route.id];
    expect(updated.label).toBe('Updated Path');
    expect(updated.color).toBe('#06B6D4');
  });

  test('removeRoute deletes a route', () => {
    const route = getState().addRoute({
      label: 'Temp Route',
      points: [{ position: { x: 0, y: 0 } }],
    });

    getState().removeRoute(route.id);
    expect(getState().routes[route.id]).toBeUndefined();
  });

  test('getRoutesByZone returns routes connected to a zone', () => {
    getState().addRoute({
      label: 'R1',
      points: [{ position: { x: 0, y: 0 } }],
      sourceZoneId: 'zone-x',
      targetZoneId: 'zone-y',
    });
    getState().addRoute({
      label: 'R2',
      points: [{ position: { x: 0, y: 0 } }],
      sourceZoneId: 'zone-y',
      targetZoneId: 'zone-z',
    });

    expect(getState().getRoutesByZone('zone-y')).toHaveLength(2);
    expect(getState().getRoutesByZone('zone-x')).toHaveLength(1);
    expect(getState().getRoutesByZone('zone-w')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

describe('Selection Slice', () => {
  test('select sets a single selection', () => {
    getState().select('zone-1', 'zone');

    expect(getState().selectedIds).toEqual(['zone-1']);
    expect(getState().selectionType).toBe('zone');
  });

  test('addToSelection adds to existing selection', () => {
    getState().select('zone-1', 'zone');
    getState().addToSelection('zone-2');

    expect(getState().selectedIds).toEqual(['zone-1', 'zone-2']);
  });

  test('removeFromSelection removes from selection', () => {
    getState().select('zone-1', 'zone');
    getState().addToSelection('zone-2');
    getState().removeFromSelection('zone-1');

    expect(getState().selectedIds).toEqual(['zone-2']);
  });

  test('clearSelection resets selection state', () => {
    getState().select('poi-1', 'poi');
    getState().clearSelection();

    expect(getState().selectedIds).toEqual([]);
    expect(getState().selectionType).toBeNull();
  });

  test('setHovered sets hovered ID', () => {
    getState().setHovered('zone-1');
    expect(getState().hoveredId).toBe('zone-1');

    getState().setHovered(null);
    expect(getState().hoveredId).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Editor State
// ---------------------------------------------------------------------------

describe('Editor Slice', () => {
  test('setStep changes current step', () => {
    getState().setStep('biomes');
    expect(getState().currentStep).toBe('biomes');

    getState().setStep('3d-preview');
    expect(getState().currentStep).toBe('3d-preview');
  });

  test('setTool changes active tool', () => {
    getState().setTool('zone');
    expect(getState().activeTool).toBe('zone');
  });

  test('setZoom clamps between 0.1 and 5', () => {
    getState().setZoom(3);
    expect(getState().zoom).toBe(3);

    getState().setZoom(10);
    expect(getState().zoom).toBe(5);

    getState().setZoom(0.01);
    expect(getState().zoom).toBe(0.1);
  });

  test('setGridSize clamps between 8 and 128', () => {
    getState().setGridSize(64);
    expect(getState().gridSize).toBe(64);

    getState().setGridSize(2);
    expect(getState().gridSize).toBe(8);

    getState().setGridSize(256);
    expect(getState().gridSize).toBe(128);
  });

  test('toggle functions work correctly', () => {
    expect(getState().snapToGrid).toBe(true);
    getState().toggleSnapToGrid();
    expect(getState().snapToGrid).toBe(false);

    expect(getState().showGrid).toBe(true);
    getState().toggleShowGrid();
    expect(getState().showGrid).toBe(false);

    expect(getState().showLabels).toBe(true);
    getState().toggleShowLabels();
    expect(getState().showLabels).toBe(false);

    expect(getState().showRoutes).toBe(true);
    getState().toggleShowRoutes();
    expect(getState().showRoutes).toBe(false);
  });

  test('biome brush controls work', () => {
    getState().setActiveBiomeBrush('forest');
    expect(getState().activeBiomeBrush).toBe('forest');

    getState().setBiomeBrushSize(3);
    expect(getState().biomeBrushSize).toBe(3);

    getState().setBiomeBrushSize(10);
    expect(getState().biomeBrushSize).toBe(5); // clamped

    getState().setBiomeBrushSize(0);
    expect(getState().biomeBrushSize).toBe(1); // clamped
  });
});

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

describe('Validation Slice', () => {
  test('setValidationReport stores report and checks', () => {
    const report = {
      levelId: 'level-1',
      versionId: 'v1',
      timestamp: new Date().toISOString(),
      overallStatus: 'pass' as const,
      checks: [
        {
          type: 'zone_connectivity' as const,
          status: 'pass' as const,
          severity: 'info' as const,
          message: 'All zones connected.',
          details: '',
          affectedEntityIds: [],
        },
      ],
      score: 100,
    };

    getState().setValidationReport(report);

    expect(getState().validationReport?.overallStatus).toBe('pass');
    expect(getState().validationChecks).toHaveLength(1);
    expect(getState().isValidating).toBe(false);
  });

  test('setIsValidating sets loading state', () => {
    getState().setIsValidating(true);
    expect(getState().isValidating).toBe(true);

    getState().setIsValidating(false);
    expect(getState().isValidating).toBe(false);
  });

  test('clearValidation resets all validation state', () => {
    getState().setValidationReport({
      levelId: 'l',
      versionId: 'v',
      timestamp: '',
      overallStatus: 'fail',
      checks: [],
      score: 0,
    });
    getState().clearValidation();

    expect(getState().validationReport).toBeNull();
    expect(getState().validationChecks).toEqual([]);
    expect(getState().isValidating).toBe(false);
    expect(getState().validationError).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Suggestions
// ---------------------------------------------------------------------------

describe('Suggestions Slice', () => {
  const mockPlan = {
    levelId: 'level-1',
    versionId: 'v1',
    timestamp: new Date().toISOString(),
    actions: [
      {
        id: 'action-1',
        type: 'add_zone' as const,
        priority: 'high' as const,
        description: 'Add safe zone',
        reasoning: 'Player needs recovery area',
        payload: {
          actionType: 'add_zone' as const,
          zoneType: 'safe' as const,
          position: { x: 100, y: 100 },
          dimensions: { width: 200, height: 150 },
          label: 'Safe Area',
        },
      },
    ],
    summary: 'Test summary',
  };

  test('setSuggestionPlan stores plan and initializes statuses', () => {
    getState().setSuggestionPlan(mockPlan);

    expect(getState().suggestionPlan).toBeDefined();
    expect(getState().suggestions['action-1']).toBeDefined();
    expect(getState().suggestions['action-1'].status).toBe('pending');
  });

  test('applySuggestion marks suggestion as applied', () => {
    getState().setSuggestionPlan(mockPlan);
    getState().applySuggestion('action-1');

    expect(getState().suggestions['action-1'].status).toBe('applied');
  });

  test('rejectSuggestion marks suggestion as rejected', () => {
    getState().setSuggestionPlan(mockPlan);
    getState().rejectSuggestion('action-1');

    expect(getState().suggestions['action-1'].status).toBe('rejected');
  });

  test('resetSuggestion returns to pending', () => {
    getState().setSuggestionPlan(mockPlan);
    getState().applySuggestion('action-1');
    getState().resetSuggestion('action-1');

    expect(getState().suggestions['action-1'].status).toBe('pending');
  });

  test('clearSuggestions resets all suggestion state', () => {
    getState().setSuggestionPlan(mockPlan);
    getState().clearSuggestions();

    expect(getState().suggestionPlan).toBeNull();
    expect(getState().suggestions).toEqual({});
  });
});
