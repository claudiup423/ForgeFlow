/**
 * Cascade delete tests — validates that removing a zone properly cascades
 * to clean up POIs, routes, route-to-route links, and selection state.
 */

import { useStore } from '../index';
import type { StoreState } from '../types';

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
    // Clipboard
    clipboard: null,
  });
}

beforeEach(() => {
  resetStore();
});

// ---------------------------------------------------------------------------
// Cascade delete: Zone → POIs
// ---------------------------------------------------------------------------

describe('Cascade Delete: Zone → POIs', () => {
  test('removing a zone deletes POIs assigned to it', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 0, y: 0 },
      dimensions: { width: 200, height: 200 },
    });

    const poi1 = getState().addPOI({
      type: 'enemy_spawn',
      label: 'E1',
      position: { x: 50, y: 50 },
      zoneId: zone.id,
    });

    const poi2 = getState().addPOI({
      type: 'trap',
      label: 'T1',
      position: { x: 80, y: 80 },
      zoneId: zone.id,
    });

    // POI in different zone — should NOT be deleted
    const unrelatedPOI = getState().addPOI({
      type: 'chest',
      label: 'C1',
      position: { x: 300, y: 300 },
    });

    expect(Object.keys(getState().pois)).toHaveLength(3);

    getState().removeZone(zone.id);

    expect(getState().zones[zone.id]).toBeUndefined();
    expect(getState().pois[poi1.id]).toBeUndefined();
    expect(getState().pois[poi2.id]).toBeUndefined();
    expect(getState().pois[unrelatedPOI.id]).toBeDefined();
    expect(Object.keys(getState().pois)).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Cascade delete: Zone → Routes
// ---------------------------------------------------------------------------

describe('Cascade Delete: Zone → Routes', () => {
  test('removing a zone deletes routes connected to it', () => {
    const zoneA = getState().addZone({
      type: 'spawn',
      label: 'Spawn',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    const zoneB = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 300, y: 0 },
      dimensions: { width: 200, height: 200 },
    });

    const zoneC = getState().addZone({
      type: 'boss',
      label: 'Boss',
      position: { x: 600, y: 0 },
      dimensions: { width: 200, height: 200 },
    });

    // Route from A→B (should be deleted when B is removed)
    const routeAB = getState().addRoute({
      label: 'A→B',
      points: [{ position: { x: 50, y: 50 } }, { position: { x: 350, y: 100 } }],
      sourceZoneId: zoneA.id,
      targetZoneId: zoneB.id,
    });

    // Route from B→C (should be deleted when B is removed)
    const routeBC = getState().addRoute({
      label: 'B→C',
      points: [{ position: { x: 400, y: 100 } }, { position: { x: 650, y: 100 } }],
      sourceZoneId: zoneB.id,
      targetZoneId: zoneC.id,
    });

    // Route from A→C (should NOT be deleted when B is removed)
    const routeAC = getState().addRoute({
      label: 'A→C',
      points: [{ position: { x: 50, y: 50 } }, { position: { x: 650, y: 100 } }],
      sourceZoneId: zoneA.id,
      targetZoneId: zoneC.id,
    });

    expect(Object.keys(getState().routes)).toHaveLength(3);

    getState().removeZone(zoneB.id);

    expect(getState().routes[routeAB.id]).toBeUndefined();
    expect(getState().routes[routeBC.id]).toBeUndefined();
    expect(getState().routes[routeAC.id]).toBeDefined();
    expect(Object.keys(getState().routes)).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Cascade delete: Zone → Routes → Route-to-Route links
// ---------------------------------------------------------------------------

describe('Cascade Delete: Zone → Routes → Route-to-Route links', () => {
  test('removing a zone cleans up route-to-route references to deleted routes', () => {
    const zoneA = getState().addZone({
      type: 'spawn',
      label: 'A',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    const zoneB = getState().addZone({
      type: 'combat',
      label: 'B',
      position: { x: 300, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    const zoneC = getState().addZone({
      type: 'boss',
      label: 'C',
      position: { x: 600, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    // River route from A→B
    const river = getState().addRoute({
      label: 'River',
      points: [{ position: { x: 50, y: 50 } }, { position: { x: 350, y: 50 } }],
      sourceZoneId: zoneA.id,
      targetZoneId: zoneB.id,
    });

    // Bridge route linked to the river (route-to-route)
    const bridge = getState().addRoute({
      label: 'Bridge',
      points: [{ position: { x: 200, y: 0 } }, { position: { x: 200, y: 100 } }],
      sourceRouteId: river.id,
      targetZoneId: zoneC.id,
    });

    expect(getState().routes[bridge.id]?.sourceRouteId).toBe(river.id);

    // Delete zone B — river should be deleted, bridge should lose sourceRouteId
    getState().removeZone(zoneB.id);

    expect(getState().routes[river.id]).toBeUndefined();
    expect(getState().routes[bridge.id]).toBeDefined();
    expect(getState().routes[bridge.id]?.sourceRouteId).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Cascade delete: Zone → Selection cleanup
// ---------------------------------------------------------------------------

describe('Cascade Delete: Zone → Selection', () => {
  test('removing a selected zone clears selection', () => {
    const zone = getState().addZone({
      type: 'safe',
      label: 'Safe',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    getState().select(zone.id, 'zone');
    expect(getState().selectedIds).toContain(zone.id);

    getState().removeZone(zone.id);

    expect(getState().selectedIds).not.toContain(zone.id);
    expect(getState().selectionType).toBeNull();
  });

  test('removing one zone from multi-selection keeps other selections', () => {
    const zoneA = getState().addZone({
      type: 'combat',
      label: 'A',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    const zoneB = getState().addZone({
      type: 'spawn',
      label: 'B',
      position: { x: 200, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    getState().select(zoneA.id, 'zone');
    getState().addToSelection(zoneB.id);
    expect(getState().selectedIds).toHaveLength(2);

    getState().removeZone(zoneA.id);

    expect(getState().selectedIds).toEqual([zoneB.id]);
    expect(getState().selectionType).toBe('zone');
  });
});

// ---------------------------------------------------------------------------
// Cascade + Undo/Redo consistency
// ---------------------------------------------------------------------------

describe('Cascade Delete: Undo/Redo consistency', () => {
  test('undo after cascade delete restores zones, POIs, and routes', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 0, y: 0 },
      dimensions: { width: 200, height: 200 },
    });

    const poi = getState().addPOI({
      type: 'enemy_spawn',
      label: 'Enemy',
      position: { x: 50, y: 50 },
      zoneId: zone.id,
    });

    const route = getState().addRoute({
      label: 'Path',
      points: [{ position: { x: 0, y: 0 } }, { position: { x: 100, y: 100 } }],
      sourceZoneId: zone.id,
    });

    // Snapshot before delete
    getState().pushSnapshot();

    getState().removeZone(zone.id);

    expect(Object.keys(getState().zones)).toHaveLength(0);
    expect(Object.keys(getState().pois)).toHaveLength(0);
    expect(Object.keys(getState().routes)).toHaveLength(0);

    // Undo restores everything
    getState().undo();

    expect(Object.keys(getState().zones)).toHaveLength(1);
    expect(Object.keys(getState().pois)).toHaveLength(1);
    expect(Object.keys(getState().routes)).toHaveLength(1);
    expect(getState().zones[zone.id]?.label).toBe('Arena');
    expect(getState().pois[poi.id]?.zoneId).toBe(zone.id);
    expect(getState().routes[route.id]?.sourceZoneId).toBe(zone.id);
  });

  test('undo does not restore selection pointing to deleted entities', () => {
    const zoneA = getState().addZone({
      type: 'combat',
      label: 'A',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    // Select zone A, then snapshot
    getState().select(zoneA.id, 'zone');
    getState().pushSnapshot();

    // Delete zone A
    getState().removeZone(zoneA.id);

    // Add zone B and select it
    const zoneB = getState().addZone({
      type: 'spawn',
      label: 'B',
      position: { x: 200, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    getState().select(zoneB.id, 'zone');
    getState().pushSnapshot();

    // Delete zone B
    getState().removeZone(zoneB.id);

    // Undo: restores to when zoneB existed and was selected
    getState().undo();
    expect(getState().selectedIds).toContain(zoneB.id);

    // Undo again: restores to when zoneA existed and was selected
    getState().undo();
    expect(getState().selectedIds).toContain(zoneA.id);
    expect(getState().zones[zoneA.id]).toBeDefined();
  });
});
