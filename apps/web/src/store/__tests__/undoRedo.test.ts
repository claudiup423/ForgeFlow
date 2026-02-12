/**
 * Undo / Redo tests — validates snapshot-based undo/redo across
 * zones, POIs, routes, and biomes.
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

describe('Undo / Redo', () => {
  test('initially cannot undo or redo', () => {
    expect(getState().canUndo).toBe(false);
    expect(getState().canRedo).toBe(false);
  });

  test('pushSnapshot enables undo', () => {
    getState().pushSnapshot();
    expect(getState().canUndo).toBe(true);
    expect(getState().canRedo).toBe(false);
  });

  test('undo restores previous zone state', () => {
    // Initial state: no zones
    getState().pushSnapshot();

    // Add a zone
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 100, y: 100 },
      dimensions: { width: 200, height: 200 },
    });

    expect(Object.keys(getState().zones)).toHaveLength(1);

    // Undo => should remove the zone
    getState().undo();
    expect(Object.keys(getState().zones)).toHaveLength(0);
    expect(getState().canRedo).toBe(true);
  });

  test('redo restores undone state', () => {
    getState().pushSnapshot();

    const zone = getState().addZone({
      type: 'spawn',
      label: 'Spawn',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    getState().undo();
    expect(Object.keys(getState().zones)).toHaveLength(0);

    getState().redo();
    expect(Object.keys(getState().zones)).toHaveLength(1);
  });

  test('new mutation after undo clears redo stack', () => {
    getState().pushSnapshot();

    getState().addZone({
      type: 'combat',
      label: 'A',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    getState().undo();
    expect(getState().canRedo).toBe(true);

    // New mutation
    getState().pushSnapshot();
    expect(getState().canRedo).toBe(false);
  });

  test('multiple undo steps work correctly', () => {
    // Step 0: empty
    getState().pushSnapshot();

    // Step 1: add zone A
    getState().addZone({
      type: 'combat',
      label: 'Zone A',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    getState().pushSnapshot();

    // Step 2: add zone B
    getState().addZone({
      type: 'boss',
      label: 'Zone B',
      position: { x: 200, y: 0 },
      dimensions: { width: 200, height: 200 },
    });

    expect(Object.keys(getState().zones)).toHaveLength(2);

    // Undo step 2 => should have zone A only
    getState().undo();
    expect(Object.keys(getState().zones)).toHaveLength(1);
    const remainingZone = Object.values(getState().zones)[0];
    expect(remainingZone.label).toBe('Zone A');

    // Undo step 1 => empty
    getState().undo();
    expect(Object.keys(getState().zones)).toHaveLength(0);
  });

  test('undo/redo preserves POIs and routes', () => {
    getState().pushSnapshot();

    // Add zone + POI + route
    const zone = getState().addZone({
      type: 'combat',
      label: 'Arena',
      position: { x: 0, y: 0 },
      dimensions: { width: 200, height: 200 },
    });

    getState().addPOI({
      type: 'enemy_spawn',
      label: 'Enemy',
      position: { x: 50, y: 50 },
      zoneId: zone.id,
    });

    getState().addRoute({
      label: 'Path',
      points: [{ position: { x: 0, y: 0 } }, { position: { x: 100, y: 100 } }],
      sourceZoneId: zone.id,
    });

    expect(Object.keys(getState().pois)).toHaveLength(1);
    expect(Object.keys(getState().routes)).toHaveLength(1);

    // Undo => everything gone
    getState().undo();
    expect(Object.keys(getState().zones)).toHaveLength(0);
    expect(Object.keys(getState().pois)).toHaveLength(0);
    expect(Object.keys(getState().routes)).toHaveLength(0);

    // Redo => everything restored
    getState().redo();
    expect(Object.keys(getState().zones)).toHaveLength(1);
    expect(Object.keys(getState().pois)).toHaveLength(1);
    expect(Object.keys(getState().routes)).toHaveLength(1);
  });

  test('clearHistory resets undo/redo stacks', () => {
    getState().pushSnapshot();
    getState().addZone({
      type: 'safe',
      label: 'Safe',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });
    getState().pushSnapshot();

    expect(getState().canUndo).toBe(true);

    getState().clearHistory();
    expect(getState().canUndo).toBe(false);
    expect(getState().canRedo).toBe(false);
  });

  test('undo with empty past is a no-op', () => {
    const before = { ...getState().zones };
    getState().undo();
    expect(getState().zones).toEqual(before);
  });

  test('redo with empty future is a no-op', () => {
    const before = { ...getState().zones };
    getState().redo();
    expect(getState().zones).toEqual(before);
  });

  test('snapshot before drag: undo restores pre-drag position', () => {
    // Create a zone at position A
    const zone = getState().addZone({
      type: 'combat',
      label: 'Movable',
      position: { x: 100, y: 100 },
      dimensions: { width: 200, height: 200 },
    });

    // Simulate what handleZoneMoveStart now does:
    // 1. pushSnapshot BEFORE the drag (captures position A)
    getState().pushSnapshot();

    // 2. Drag zone to position B
    getState().updateZone(zone.id, {
      position: { x: 500, y: 500 },
    });

    // Current state should be position B
    expect(getState().zones[zone.id].position).toEqual({ x: 500, y: 500 });

    // Undo should restore position A (pre-drag)
    getState().undo();
    expect(getState().zones[zone.id].position).toEqual({ x: 100, y: 100 });

    // Redo should go back to position B
    getState().redo();
    expect(getState().zones[zone.id].position).toEqual({ x: 500, y: 500 });
  });

  test('snapshot before resize: undo restores pre-resize dimensions', () => {
    const zone = getState().addZone({
      type: 'puzzle',
      label: 'Resizable',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
    });

    // Simulate handleResizeStart: push snapshot first
    getState().pushSnapshot();

    // Resize the zone
    getState().updateZone(zone.id, {
      dimensions: { width: 300, height: 250 },
    });

    expect(getState().zones[zone.id].dimensions).toEqual({ width: 300, height: 250 });

    // Undo restores original dimensions
    getState().undo();
    expect(getState().zones[zone.id].dimensions).toEqual({ width: 100, height: 100 });

    // Redo restores resized dimensions
    getState().redo();
    expect(getState().zones[zone.id].dimensions).toEqual({ width: 300, height: 250 });
  });

  test('respects MAX_HISTORY limit of 50 snapshots', () => {
    // Push 55 snapshots
    for (let i = 0; i < 55; i++) {
      getState().pushSnapshot();
    }

    // Past should be capped at 50
    expect(getState().past.length).toBeLessThanOrEqual(50);
  });
});
