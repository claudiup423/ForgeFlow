/**
 * Clipboard tests — copy, paste, duplicate with ID remapping and route
 * reference preservation.
 */

import { useStore } from '../index';
import type { StoreState } from '../types';
import { collectEntities, cloneEntities } from '../slices/clipboardSlice';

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

// ---------------------------------------------------------------------------
// Pure function tests
// ---------------------------------------------------------------------------

describe('collectEntities', () => {
  test('collects zones, POIs inside zones, and routes between zones', () => {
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
    const poi = getState().addPOI({
      type: 'enemy_spawn',
      label: 'E1',
      position: { x: 50, y: 50 },
      zoneId: zoneA.id,
    });
    const route = getState().addRoute({
      label: 'R1',
      points: [{ position: { x: 50, y: 50 } }, { position: { x: 250, y: 50 } }],
      sourceZoneId: zoneA.id,
      targetZoneId: zoneB.id,
    });

    const state = getState();
    const result = collectEntities(
      [zoneA.id, zoneB.id],
      state.zones,
      state.pois,
      state.routes,
    );

    expect(result.zones).toHaveLength(2);
    expect(result.pois).toHaveLength(1);
    expect(result.pois[0].id).toBe(poi.id);
    expect(result.routes).toHaveLength(1);
    expect(result.routes[0].id).toBe(route.id);
  });
});

describe('cloneEntities', () => {
  test('generates new IDs and offsets positions', () => {
    const zoneA = getState().addZone({
      type: 'combat',
      label: 'A',
      position: { x: 100, y: 200 },
      dimensions: { width: 100, height: 100 },
    });

    const state = getState();
    const { zones, idMap } = cloneEntities(
      [state.zones[zoneA.id]],
      [],
      [],
      { x: 40, y: 40 },
    );

    expect(zones).toHaveLength(1);
    expect(zones[0].id).not.toBe(zoneA.id);
    expect(zones[0].position).toEqual({ x: 140, y: 240 });
    expect(idMap[zoneA.id]).toBe(zones[0].id);
  });

  test('remaps route zone references to cloned zone IDs', () => {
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
    const route = getState().addRoute({
      label: 'R1',
      points: [{ position: { x: 50, y: 50 } }, { position: { x: 250, y: 50 } }],
      sourceZoneId: zoneA.id,
      targetZoneId: zoneB.id,
    });

    const state = getState();
    const { zones, routes, idMap } = cloneEntities(
      [state.zones[zoneA.id], state.zones[zoneB.id]],
      [],
      [state.routes[route.id]],
      { x: 0, y: 100 },
    );

    expect(routes).toHaveLength(1);
    expect(routes[0].id).not.toBe(route.id);
    // Route source/target should point to the NEW zone IDs
    expect(routes[0].sourceZoneId).toBe(idMap[zoneA.id]);
    expect(routes[0].targetZoneId).toBe(idMap[zoneB.id]);
    // New zone IDs should exist in cloned zones
    expect(zones.find((z) => z.id === idMap[zoneA.id])).toBeDefined();
    expect(zones.find((z) => z.id === idMap[zoneB.id])).toBeDefined();
  });

  test('remaps POI zoneId to cloned zone ID', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'A',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    const poi = getState().addPOI({
      type: 'enemy_spawn',
      label: 'E1',
      position: { x: 50, y: 50 },
      zoneId: zone.id,
    });

    const state = getState();
    const { pois, idMap } = cloneEntities(
      [state.zones[zone.id]],
      [state.pois[poi.id]],
      [],
      { x: 40, y: 40 },
    );

    expect(pois).toHaveLength(1);
    expect(pois[0].zoneId).toBe(idMap[zone.id]);
  });
});

// ---------------------------------------------------------------------------
// Store action tests
// ---------------------------------------------------------------------------

describe('Clipboard Slice', () => {
  test('copySelection stores entities in clipboard', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 0, y: 0 },
      dimensions: { width: 200, height: 200 },
    });
    getState().select(zone.id, 'zone');
    getState().copySelection();

    expect(getState().clipboard).not.toBeNull();
    expect(getState().clipboard!.zones).toHaveLength(1);
  });

  test('paste creates new entities with new IDs', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 0, y: 0 },
      dimensions: { width: 200, height: 200 },
    });
    getState().select(zone.id, 'zone');
    getState().copySelection();
    getState().paste();

    // Should now have 2 zones with different IDs
    const allZones = Object.values(getState().zones);
    expect(allZones).toHaveLength(2);
    expect(allZones[0].id).not.toBe(allZones[1].id);
  });

  test('paste pushes undo snapshot', () => {
    const zone = getState().addZone({
      type: 'spawn',
      label: 'Spawn',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    getState().select(zone.id, 'zone');
    getState().copySelection();
    getState().paste();

    expect(getState().canUndo).toBe(true);
  });

  test('duplicateSelection creates clones with offset', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 100, y: 100 },
      dimensions: { width: 200, height: 200 },
    });
    getState().select(zone.id, 'zone');
    getState().duplicateSelection();

    const allZones = Object.values(getState().zones);
    expect(allZones).toHaveLength(2);

    const clone = allZones.find((z) => z.id !== zone.id)!;
    expect(clone.position.x).toBe(140); // 100 + 40 offset
    expect(clone.position.y).toBe(140);
    expect(clone.label).toBe('Arena');
  });

  test('duplicateSelection selects the new entities', () => {
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    getState().select(zone.id, 'zone');
    getState().duplicateSelection();

    // Selection should be the cloned zone, not the original
    expect(getState().selectedIds).toHaveLength(1);
    expect(getState().selectedIds[0]).not.toBe(zone.id);
  });

  test('copy+paste preserves route references between pasted zones', () => {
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
    getState().addRoute({
      label: 'R1',
      points: [{ position: { x: 50, y: 50 } }, { position: { x: 250, y: 50 } }],
      sourceZoneId: zoneA.id,
      targetZoneId: zoneB.id,
    });

    // Select both zones (route between them is collected implicitly)
    getState().select(zoneA.id, 'zone');
    getState().addToSelection(zoneB.id);
    getState().copySelection();
    getState().paste();

    const allRoutes = Object.values(getState().routes);
    expect(allRoutes).toHaveLength(2); // original + cloned

    const clonedRoute = allRoutes.find(
      (r) => r.sourceZoneId !== zoneA.id && r.sourceZoneId !== null,
    )!;
    // Cloned route should reference cloned zones, not originals
    expect(clonedRoute.sourceZoneId).not.toBe(zoneA.id);
    expect(clonedRoute.targetZoneId).not.toBe(zoneB.id);
    // And those cloned zone IDs should actually exist
    expect(getState().zones[clonedRoute.sourceZoneId!]).toBeDefined();
    expect(getState().zones[clonedRoute.targetZoneId!]).toBeDefined();
  });

  test('copySelection with no selection is a no-op', () => {
    getState().copySelection();
    expect(getState().clipboard).toBeNull();
  });

  test('paste with no clipboard is a no-op', () => {
    const zoneCountBefore = Object.keys(getState().zones).length;
    getState().paste();
    expect(Object.keys(getState().zones).length).toBe(zoneCountBefore);
  });
});
