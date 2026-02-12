import {
  ZONE_TYPES,
  ZONE_COLORS,
  POI_TYPES,
  POI_COLORS,
  BIOME_TYPES,
  BIOME_COLORS,
  GROUND_MATERIALS,
  LIGHTING_PROFILES,
  AMBIENT_SOUNDS,
  EDITOR_STEPS,
  EDITOR_TOOLS,
  EXPORT_FORMATS,
  VALIDATION_CHECK_TYPES,
  SUGGESTION_ACTION_TYPES,
  ROUTE_TERRAINS,
  ROUTE_TERRAIN_COLORS,
  ROUTE_TERRAIN_LABELS,
  ROUTE_TERRAIN_DEFAULTS,
  SAVE_SCHEMA_VERSION,
  SAVE_FILE_REQUIRED_KEYS,
  validateSaveFile,
} from '../index';

import type {
  Zone,
  ZoneCreate,
  ZoneType,
  POI,
  POICreate,
  POIType,
  Route,
  RouteCreate,
  BiomeConfig,
  BiomeType,
  ValidationCheck,
  ValidationReport,
  SuggestionAction,
  SuggestionPlan,
  ExportRequest,
  EditorStep,
  EditorTool,
  Vector2,
  Vector3,
  Dimensions,
  ProjectSaveFile,
} from '../index';

import * as fs from 'fs';
import * as path from 'path';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

describe('Schema Constants', () => {
  test('ZONE_TYPES contains all expected types', () => {
    expect(ZONE_TYPES).toEqual(['spawn', 'combat', 'boss', 'puzzle', 'loot', 'safe', 'water', 'volcano', 'canyon', 'glacier', 'swamp']);
    expect(ZONE_TYPES).toHaveLength(11);
  });

  test('ZONE_COLORS has a color for every zone type', () => {
    for (const type of ZONE_TYPES) {
      expect(ZONE_COLORS[type]).toBeDefined();
      expect(ZONE_COLORS[type]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  test('POI_TYPES contains all expected types', () => {
    expect(POI_TYPES).toEqual(['enemy_spawn', 'trap', 'chest', 'objective', 'wall', 'cover']);
    expect(POI_TYPES).toHaveLength(6);
  });

  test('POI_COLORS has a color for every POI type', () => {
    for (const type of POI_TYPES) {
      expect(POI_COLORS[type]).toBeDefined();
      expect(POI_COLORS[type]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  test('BIOME_TYPES contains all expected types', () => {
    expect(BIOME_TYPES).toEqual(['forest', 'lava', 'water', 'ruins', 'cave', 'swamp']);
    expect(BIOME_TYPES).toHaveLength(6);
  });

  test('BIOME_COLORS has a color for every biome type', () => {
    for (const type of BIOME_TYPES) {
      expect(BIOME_COLORS[type]).toBeDefined();
      expect(BIOME_COLORS[type]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  test('ROUTE_TERRAINS contains all expected types', () => {
    expect(ROUTE_TERRAINS).toEqual(['road', 'river', 'lava_flow', 'bridge', 'ice', 'swamp_path']);
    expect(ROUTE_TERRAINS).toHaveLength(6);
  });

  test('ROUTE_TERRAIN_COLORS has a color for every route terrain type', () => {
    for (const type of ROUTE_TERRAINS) {
      expect(ROUTE_TERRAIN_COLORS[type]).toBeDefined();
      expect(ROUTE_TERRAIN_COLORS[type]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  test('ROUTE_TERRAIN_LABELS has a label for every route terrain type', () => {
    for (const type of ROUTE_TERRAINS) {
      expect(ROUTE_TERRAIN_LABELS[type]).toBeDefined();
      expect(typeof ROUTE_TERRAIN_LABELS[type]).toBe('string');
    }
  });

  test('ROUTE_TERRAIN_DEFAULTS has gameplay values for every route terrain type', () => {
    for (const type of ROUTE_TERRAINS) {
      const defaults = ROUTE_TERRAIN_DEFAULTS[type];
      expect(defaults).toBeDefined();
      expect(typeof defaults.cost).toBe('number');
      expect(defaults.cost).toBeGreaterThan(0);
      expect(typeof defaults.speedMultiplier).toBe('number');
      expect(defaults.speedMultiplier).toBeGreaterThan(0);
    }
  });

  test('GROUND_MATERIALS has a material for every biome type', () => {
    for (const type of BIOME_TYPES) {
      expect(GROUND_MATERIALS[type]).toBeDefined();
      expect(typeof GROUND_MATERIALS[type]).toBe('string');
    }
  });

  test('LIGHTING_PROFILES contains all expected profiles', () => {
    expect(LIGHTING_PROFILES).toHaveLength(6);
    expect(LIGHTING_PROFILES).toContain('sunlit_canopy');
    expect(LIGHTING_PROFILES).toContain('volcanic_glow');
  });

  test('AMBIENT_SOUNDS contains all expected sounds', () => {
    expect(AMBIENT_SOUNDS).toHaveLength(6);
    expect(AMBIENT_SOUNDS).toContain('forest_birds_wind');
    expect(AMBIENT_SOUNDS).toContain('lava_rumble');
  });

  test('EDITOR_STEPS contains all workflow steps in order', () => {
    expect(EDITOR_STEPS).toEqual(['layout', 'biomes', '3d-preview', 'validate', 'export']);
  });

  test('EDITOR_TOOLS contains all tools', () => {
    expect(EDITOR_TOOLS).toEqual(['select', 'zone', 'poi', 'route', 'objective', 'eraser']);
  });

  test('EXPORT_FORMATS contains all supported formats', () => {
    expect(EXPORT_FORMATS).toEqual(['unreal', 'unity', 'glb']);
  });

  test('VALIDATION_CHECK_TYPES contains all check types', () => {
    expect(VALIDATION_CHECK_TYPES).toEqual([
      'zone_connectivity',
      'enemy_density',
      'boss_difficulty',
      'route_optimization',
      'spawn_safety',
    ]);
  });

  test('SUGGESTION_ACTION_TYPES contains all action types', () => {
    expect(SUGGESTION_ACTION_TYPES).toEqual([
      'add_zone',
      'move_poi',
      'remove_enemy',
      'add_cover',
      'adjust_route',
      'add_poi',
    ]);
  });
});

// ---------------------------------------------------------------------------
// Type shape validation (runtime structural checks)
// ---------------------------------------------------------------------------

describe('Type Shape Validation', () => {
  test('Zone object has correct shape', () => {
    const zone: Zone = {
      id: '123',
      type: 'combat',
      shape: 'rectangle',
      label: 'Test Zone',
      position: { x: 0, y: 0 },
      dimensions: { width: 100, height: 100 },
      rotation: 0,
      biomeId: null,
      metadata: {},
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    };

    expect(zone.id).toBe('123');
    expect(zone.type).toBe('combat');
    expect(zone.position.x).toBe(0);
    expect(zone.dimensions.width).toBe(100);
    expect(zone.biomeId).toBeNull();
  });

  test('ZoneCreate has required fields', () => {
    const create: ZoneCreate = {
      type: 'spawn',
      label: 'Spawn A',
      position: { x: 50, y: 50 },
      dimensions: { width: 200, height: 150 },
    };

    expect(create.type).toBe('spawn');
    expect(create.rotation).toBeUndefined();
    expect(create.metadata).toBeUndefined();
  });

  test('POI object has correct shape', () => {
    const poi: POI = {
      id: '456',
      type: 'enemy_spawn',
      label: 'Enemy 1',
      position: { x: 100, y: 200 },
      zoneId: '123',
      properties: { difficulty: 5 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    };

    expect(poi.type).toBe('enemy_spawn');
    expect(poi.zoneId).toBe('123');
    expect(poi.properties.difficulty).toBe(5);
  });

  test('Route object has correct shape with bezier control points', () => {
    const route: Route = {
      id: '789',
      label: 'Route A-B',
      points: [
        { position: { x: 0, y: 0 }, controlPoint1: { x: 50, y: -20 } },
        { position: { x: 200, y: 100 }, controlPoint2: { x: 150, y: 120 } },
      ],
      sourceZoneId: 'zone-1',
      targetZoneId: 'zone-2',
      sourceRouteId: null,
      targetRouteId: null,
      sourceAnchor: null,
      targetAnchor: null,
      color: '#06B6D4',
      animated: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    };

    expect(route.points).toHaveLength(2);
    expect(route.points[0].controlPoint1).toEqual({ x: 50, y: -20 });
    expect(route.animated).toBe(true);
  });

  test('BiomeConfig has correct shape with gameplay modifiers', () => {
    const biome: BiomeConfig = {
      id: 'biome-1',
      type: 'forest',
      groundMaterial: 'Forest Floor',
      foliageDensity: 75,
      lightingProfile: 'sunlit_canopy',
      ambientSound: 'forest_birds_wind',
      gameplayModifiers: {
        enabled: true,
        movementSpeedMultiplier: 1.0,
        visibilityRange: 100,
        damageMultiplier: 1.0,
      },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    };

    expect(biome.type).toBe('forest');
    expect(biome.gameplayModifiers.enabled).toBe(true);
    expect(biome.foliageDensity).toBe(75);
  });

  test('ValidationReport has correct shape', () => {
    const report: ValidationReport = {
      levelId: 'level-1',
      versionId: 'v1',
      timestamp: '2024-01-01T00:00:00Z',
      overallStatus: 'pass',
      checks: [
        {
          type: 'zone_connectivity',
          status: 'pass',
          severity: 'info',
          message: 'All zones connected.',
          details: '',
          affectedEntityIds: [],
        },
      ],
      score: 100,
    };

    expect(report.overallStatus).toBe('pass');
    expect(report.checks).toHaveLength(1);
    expect(report.score).toBe(100);
  });

  test('SuggestionPlan has correct shape', () => {
    const plan: SuggestionPlan = {
      levelId: 'level-1',
      versionId: 'v1',
      timestamp: '2024-01-01T00:00:00Z',
      actions: [
        {
          id: 'action-1',
          type: 'add_zone',
          priority: 'high',
          description: 'Add a safe zone near spawn',
          reasoning: 'Players need a recovery area',
          payload: {
            actionType: 'add_zone',
            zoneType: 'safe',
            position: { x: 100, y: 100 },
            dimensions: { width: 200, height: 150 },
            label: 'Recovery Area',
          },
        },
      ],
      summary: 'Suggested adding a safe zone for better player flow.',
    };

    expect(plan.actions).toHaveLength(1);
    expect(plan.actions[0].type).toBe('add_zone');
    expect(plan.actions[0].payload.actionType).toBe('add_zone');
  });

  test('ExportRequest has correct shape', () => {
    const request: ExportRequest = {
      levelId: 'level-1',
      versionId: 'v1',
      format: 'unreal',
      options: {
        includeMetadata: true,
        includeBiomes: true,
        scale: 100,
      },
    };

    expect(request.format).toBe('unreal');
    expect(request.options?.scale).toBe(100);
  });
});

// ---------------------------------------------------------------------------
// Cross-reference validation
// ---------------------------------------------------------------------------

describe('Cross-Reference Validation', () => {
  test('all zone types have corresponding colors', () => {
    const zoneTypeSet = new Set<string>(ZONE_TYPES);
    const colorKeys = Object.keys(ZONE_COLORS);
    expect(colorKeys.sort()).toEqual([...zoneTypeSet].sort());
  });

  test('all POI types have corresponding colors', () => {
    const poiTypeSet = new Set<string>(POI_TYPES);
    const colorKeys = Object.keys(POI_COLORS);
    expect(colorKeys.sort()).toEqual([...poiTypeSet].sort());
  });

  test('all biome types have corresponding ground materials', () => {
    const biomeTypeSet = new Set<string>(BIOME_TYPES);
    const materialKeys = Object.keys(GROUND_MATERIALS);
    expect(materialKeys.sort()).toEqual([...biomeTypeSet].sort());
  });

  test('all biome types have corresponding colors', () => {
    const biomeTypeSet = new Set<string>(BIOME_TYPES);
    const colorKeys = Object.keys(BIOME_COLORS);
    expect(colorKeys.sort()).toEqual([...biomeTypeSet].sort());
  });

  test('all route terrain types have corresponding colors', () => {
    const terrainTypeSet = new Set<string>(ROUTE_TERRAINS);
    const colorKeys = Object.keys(ROUTE_TERRAIN_COLORS);
    expect(colorKeys.sort()).toEqual([...terrainTypeSet].sort());
  });

  test('all route terrain types have corresponding labels', () => {
    const terrainTypeSet = new Set<string>(ROUTE_TERRAINS);
    const labelKeys = Object.keys(ROUTE_TERRAIN_LABELS);
    expect(labelKeys.sort()).toEqual([...terrainTypeSet].sort());
  });
});

// ---------------------------------------------------------------------------
// Save file schema validation
// ---------------------------------------------------------------------------

describe('ProjectSaveFile Schema', () => {
  const fixturesDir = path.resolve(__dirname, 'fixtures');

  function loadFixture(name: string): unknown {
    const raw = fs.readFileSync(path.join(fixturesDir, name), 'utf8');
    return JSON.parse(raw);
  }

  test('SAVE_SCHEMA_VERSION is a positive integer', () => {
    expect(Number.isInteger(SAVE_SCHEMA_VERSION)).toBe(true);
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThan(0);
  });

  test('SAVE_FILE_REQUIRED_KEYS lists all mandatory fields', () => {
    expect(SAVE_FILE_REQUIRED_KEYS).toContain('schema_version');
    expect(SAVE_FILE_REQUIRED_KEYS).toContain('saved_at');
    expect(SAVE_FILE_REQUIRED_KEYS).toContain('project_id');
    expect(SAVE_FILE_REQUIRED_KEYS).toContain('level_id');
    expect(SAVE_FILE_REQUIRED_KEYS).toContain('level_name');
    expect(SAVE_FILE_REQUIRED_KEYS).toContain('editor_settings');
    expect(SAVE_FILE_REQUIRED_KEYS).toContain('editor_state');
  });

  test('minimal_save.json passes validation', () => {
    const data = loadFixture('minimal_save.json');
    const errors = validateSaveFile(data);
    expect(errors).toEqual([]);
  });

  test('full_save.json passes validation', () => {
    const data = loadFixture('full_save.json');
    const errors = validateSaveFile(data);
    expect(errors).toEqual([]);
  });

  test('full_save.json has current schema version', () => {
    const data = loadFixture('full_save.json') as ProjectSaveFile;
    expect(data.schema_version).toBe(SAVE_SCHEMA_VERSION);
  });

  test('full_save.json contains zones, routes, pois, biomes', () => {
    const data = loadFixture('full_save.json') as ProjectSaveFile;
    expect(Object.keys(data.editor_state.zones).length).toBeGreaterThan(0);
    expect(Object.keys(data.editor_state.routes).length).toBeGreaterThan(0);
    expect(Object.keys(data.editor_state.pois).length).toBeGreaterThan(0);
    expect(Object.keys(data.editor_state.biomes).length).toBeGreaterThan(0);
  });

  test('v1_save.json has schema_version 1 (older format)', () => {
    const data = loadFixture('v1_save.json') as { schema_version: number };
    expect(data.schema_version).toBe(1);
    expect(data.schema_version).toBeLessThan(SAVE_SCHEMA_VERSION);
  });

  test('v1_save.json still passes basic structure validation', () => {
    const data = loadFixture('v1_save.json');
    const errors = validateSaveFile(data);
    // v1 is missing unitConfig/snapConfig in editor_settings — should report those
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e: string) => e.includes('unitConfig'))).toBe(true);
  });

  test('rejects non-object input', () => {
    expect(validateSaveFile(null)).toEqual(['Save file must be a JSON object']);
    expect(validateSaveFile('string')).toEqual(['Save file must be a JSON object']);
    expect(validateSaveFile(42)).toEqual(['Save file must be a JSON object']);
    expect(validateSaveFile([])).toEqual(['Save file must be a JSON object']);
  });

  test('reports missing required fields', () => {
    const errors = validateSaveFile({});
    expect(errors.length).toBe(SAVE_FILE_REQUIRED_KEYS.length);
    for (const key of SAVE_FILE_REQUIRED_KEYS) {
      expect(errors.some((e: string) => e.includes(key))).toBe(true);
    }
  });

  test('reports type mismatches', () => {
    const bad = {
      schema_version: 'not a number',
      saved_at: 123,
      project_id: 456,
      level_id: true,
      level_name: 789,
      editor_settings: 'not an object',
      editor_state: 'not an object',
    };
    const errors = validateSaveFile(bad);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e: string) => e.includes('schema_version'))).toBe(true);
    expect(errors.some((e: string) => e.includes('saved_at'))).toBe(true);
  });
});
