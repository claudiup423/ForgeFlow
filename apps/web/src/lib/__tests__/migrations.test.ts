import { migrateSaveFile } from '../migrations/savefile';
import { SAVE_SCHEMA_VERSION, validateSaveFile } from '@forgeflow/schemas';

// A valid v1 save file (missing unitConfig, snapConfig, zoom, panOffset)
const v1Save = {
  schema_version: 1,
  saved_at: '2026-01-15T08:00:00.000Z',
  project_id: 'proj-001',
  level_id: 'lvl-001',
  level_name: 'Legacy Level',
  editor_settings: {
    gridSize: 32,
    snapToGrid: true,
    showGrid: true,
    showLabels: true,
    showRoutes: true,
  },
  editor_state: {
    zones: {
      'zone-1': {
        id: 'zone-1',
        type: 'spawn',
        label: 'Spawn',
        position: { x: 0, y: 0 },
        dimensions: { width: 100, height: 100 },
        createdAt: '2026-01-15T08:00:00.000Z',
        updatedAt: '2026-01-15T08:00:00.000Z',
      },
    },
    routes: {},
    pois: {},
    biomes: {},
  },
};

// A valid v2 save file (already current)
const v2Save = {
  schema_version: 2,
  saved_at: '2026-02-12T10:00:00.000Z',
  project_id: 'proj-002',
  level_id: 'lvl-002',
  level_name: 'Current Level',
  editor_settings: {
    gridSize: 32,
    snapToGrid: true,
    showGrid: true,
    showLabels: true,
    showRoutes: true,
    unitConfig: { unitsPerMeter: 1, system: 'metric' },
    snapConfig: { mode: 'grid', tolerance: 10 },
    zoom: 1,
    panOffset: { x: 0, y: 0 },
  },
  editor_state: {
    zones: {},
    routes: {},
    pois: {},
    biomes: {},
  },
};

describe('migrateSaveFile', () => {
  test('v1 → v2 adds unitConfig and snapConfig', () => {
    const result = migrateSaveFile(v1Save);
    expect(result.migrated).toBe(true);
    expect(result.from_version).toBe(1);
    expect(result.to_version).toBe(SAVE_SCHEMA_VERSION);
    expect(result.steps).toEqual(['v1 → v2']);

    const settings = result.output.editor_settings as Record<string, unknown>;
    expect(settings.unitConfig).toEqual({ unitsPerMeter: 1, system: 'metric' });
    expect(settings.snapConfig).toEqual({ mode: 'grid', tolerance: 10 });
    expect(settings.zoom).toBe(1);
    expect(settings.panOffset).toEqual({ x: 0, y: 0 });
  });

  test('v1 → v2 preserves existing editor settings', () => {
    const result = migrateSaveFile(v1Save);
    const settings = result.output.editor_settings as Record<string, unknown>;
    expect(settings.gridSize).toBe(32);
    expect(settings.snapToGrid).toBe(true);
    expect(settings.showGrid).toBe(true);
  });

  test('v1 → v2 preserves entity data', () => {
    const result = migrateSaveFile(v1Save);
    const state = result.output.editor_state as Record<string, unknown>;
    const zones = state.zones as Record<string, unknown>;
    expect(Object.keys(zones)).toEqual(['zone-1']);
  });

  test('v1 → v2 result passes validateSaveFile', () => {
    const result = migrateSaveFile(v1Save);
    const errors = validateSaveFile(result.output);
    expect(errors).toEqual([]);
  });

  test('v2 file returns migrated=false (already current)', () => {
    const result = migrateSaveFile(v2Save);
    expect(result.migrated).toBe(false);
    expect(result.from_version).toBe(2);
    expect(result.to_version).toBe(2);
    expect(result.steps).toEqual([]);
  });

  test('does not mutate input object', () => {
    const original = JSON.parse(JSON.stringify(v1Save));
    migrateSaveFile(v1Save);
    expect(v1Save).toEqual(original);
  });

  test('throws on non-object input', () => {
    expect(() => migrateSaveFile(null)).toThrow('must be a JSON object');
    expect(() => migrateSaveFile('string')).toThrow('must be a JSON object');
    expect(() => migrateSaveFile([])).toThrow('must be a JSON object');
  });

  test('throws on missing schema_version', () => {
    expect(() => migrateSaveFile({})).toThrow('Invalid or missing schema_version');
  });

  test('throws on schema_version newer than supported', () => {
    expect(() => migrateSaveFile({ schema_version: 999 })).toThrow('newer than supported');
  });

  test('throws on invalid schema_version type', () => {
    expect(() => migrateSaveFile({ schema_version: 'two' })).toThrow('Invalid or missing schema_version');
  });

  test('schema_version is updated after migration', () => {
    const result = migrateSaveFile(v1Save);
    expect(result.output.schema_version).toBe(SAVE_SCHEMA_VERSION);
  });
});
