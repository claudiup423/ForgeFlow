/**
 * Round-trip integrity tests.
 *
 * Proves: serialize → JSON → parse → deserialize → identical state.
 * Deterministic key ordering is verified.
 */

import { serializeState, serializeToJSON, deserializeState } from '../serialization';
import { SAVE_SCHEMA_VERSION } from '@forgeflow/schemas';

// A realistic editor state
const sampleState = {
  zones: {
    'zone-aaa': {
      id: 'zone-aaa',
      type: 'spawn',
      label: 'Player Spawn',
      position: { x: 100, y: 200 },
      dimensions: { width: 250, height: 180 },
      shape: 'rectangle',
      zIndex: 0,
      createdAt: '2026-02-12T10:00:00.000Z',
      updatedAt: '2026-02-12T10:00:00.000Z',
    },
    'zone-bbb': {
      id: 'zone-bbb',
      type: 'combat',
      label: 'Arena',
      position: { x: 500, y: 300 },
      dimensions: { width: 400, height: 350 },
      shape: 'rectangle',
      zIndex: 1,
      createdAt: '2026-02-12T10:01:00.000Z',
      updatedAt: '2026-02-12T10:01:00.000Z',
    },
  },
  routes: {
    'route-001': {
      id: 'route-001',
      label: 'Main Path',
      points: [
        { position: { x: 225, y: 290 } },
        { position: { x: 500, y: 475 } },
      ],
      sourceZoneId: 'zone-aaa',
      targetZoneId: 'zone-bbb',
      terrain: 'path',
      terrainCost: 1.0,
      movementSpeedMultiplier: 1.0,
      color: '#06B6D4',
      width: 3,
      animated: false,
      createdAt: '2026-02-12T10:05:00.000Z',
      updatedAt: '2026-02-12T10:05:00.000Z',
    },
  },
  pois: {
    'poi-001': {
      id: 'poi-001',
      type: 'spawn',
      label: 'Spawn Point',
      position: { x: 150, y: 250 },
      zoneId: 'zone-aaa',
      createdAt: '2026-02-12T10:03:00.000Z',
      updatedAt: '2026-02-12T10:03:00.000Z',
    },
  },
  biomes: {},
  gridSize: 32,
  snapToGrid: true,
  showGrid: true,
  showLabels: true,
  showRoutes: true,
  unitConfig: { unitsPerMeter: 1, system: 'metric' as const },
  snapMode: 'grid',
  snapTolerance: 10,
  zoom: 1.5,
  panOffset: { x: -200, y: -100 },
};

const metadata = {
  project_id: 'proj-test-001',
  level_id: 'lvl-test-001',
  level_name: 'Test Level',
  app_version: '0.1.0',
};

describe('Round-trip Integrity', () => {
  test('serialize → JSON → deserialize preserves all entity data', () => {
    const saveFile = serializeState(sampleState, metadata);
    const json = serializeToJSON(saveFile);
    const result = deserializeState(json);

    // Entity data must match
    expect(result.editorState.zones).toEqual(sampleState.zones);
    expect(result.editorState.routes).toEqual(sampleState.routes);
    expect(result.editorState.pois).toEqual(sampleState.pois);
    expect(result.editorState.biomes).toEqual(sampleState.biomes);
  });

  test('serialize → JSON → deserialize preserves editor settings', () => {
    const saveFile = serializeState(sampleState, metadata);
    const json = serializeToJSON(saveFile);
    const result = deserializeState(json);

    expect(result.editorSettings.gridSize).toBe(sampleState.gridSize);
    expect(result.editorSettings.snapToGrid).toBe(sampleState.snapToGrid);
    expect(result.editorSettings.showGrid).toBe(sampleState.showGrid);
    expect(result.editorSettings.showLabels).toBe(sampleState.showLabels);
    expect(result.editorSettings.showRoutes).toBe(sampleState.showRoutes);
    expect(result.editorSettings.unitConfig).toEqual(sampleState.unitConfig);
    expect(result.editorSettings.snapMode).toBe(sampleState.snapMode);
    expect(result.editorSettings.snapTolerance).toBe(sampleState.snapTolerance);
    expect(result.editorSettings.zoom).toBe(sampleState.zoom);
    expect(result.editorSettings.panOffset).toEqual(sampleState.panOffset);
  });

  test('serialize → JSON → deserialize preserves metadata', () => {
    const saveFile = serializeState(sampleState, metadata);
    const json = serializeToJSON(saveFile);
    const result = deserializeState(json);

    expect(result.metadata.project_id).toBe(metadata.project_id);
    expect(result.metadata.level_id).toBe(metadata.level_id);
    expect(result.metadata.level_name).toBe(metadata.level_name);
    expect(result.metadata.app_version).toBe(metadata.app_version);
    expect(result.metadata.schema_version).toBe(SAVE_SCHEMA_VERSION);
  });

  test('JSON output is deterministic (same input → same output)', () => {
    const saveFile1 = serializeState(sampleState, metadata);
    const saveFile2 = serializeState(sampleState, metadata);

    // Override saved_at for comparison (it uses new Date())
    saveFile1.saved_at = '2026-02-12T12:00:00.000Z';
    saveFile2.saved_at = '2026-02-12T12:00:00.000Z';

    const json1 = serializeToJSON(saveFile1);
    const json2 = serializeToJSON(saveFile2);

    expect(json1).toBe(json2);
  });

  test('keys are sorted in output JSON', () => {
    const saveFile = serializeState(sampleState, metadata);
    const json = serializeToJSON(saveFile);

    // Parse back and check top-level key ordering
    const parsed = JSON.parse(json);
    const keys = Object.keys(parsed);
    const sortedKeys = [...keys].sort();
    expect(keys).toEqual(sortedKeys);
  });

  test('entity IDs are preserved through round-trip', () => {
    const saveFile = serializeState(sampleState, metadata);
    const json = serializeToJSON(saveFile);
    const result = deserializeState(json);

    // Zone IDs match
    expect(Object.keys(result.editorState.zones).sort()).toEqual(
      Object.keys(sampleState.zones).sort(),
    );

    // Route IDs match
    expect(Object.keys(result.editorState.routes).sort()).toEqual(
      Object.keys(sampleState.routes).sort(),
    );

    // POI IDs match
    expect(Object.keys(result.editorState.pois).sort()).toEqual(
      Object.keys(sampleState.pois).sort(),
    );
  });

  test('double round-trip produces identical output', () => {
    // serialize → JSON → deserialize → serialize again → JSON
    const saveFile1 = serializeState(sampleState, metadata);
    saveFile1.saved_at = '2026-02-12T12:00:00.000Z';
    const json1 = serializeToJSON(saveFile1);

    const result = deserializeState(json1);

    const saveFile2 = serializeState(
      {
        zones: result.editorState.zones,
        routes: result.editorState.routes,
        pois: result.editorState.pois,
        biomes: result.editorState.biomes,
        ...result.editorSettings,
      },
      {
        project_id: result.metadata.project_id,
        level_id: result.metadata.level_id,
        level_name: result.metadata.level_name,
        app_version: result.metadata.app_version,
      },
    );
    saveFile2.saved_at = '2026-02-12T12:00:00.000Z';
    const json2 = serializeToJSON(saveFile2);

    expect(json1).toBe(json2);
  });

  test('rejects invalid JSON string', () => {
    expect(() => deserializeState('not json{')).toThrow('Invalid JSON');
  });

  test('rejects structurally invalid save data', () => {
    expect(() => deserializeState('{"schema_version": 2}')).toThrow('validation failed');
  });
});
