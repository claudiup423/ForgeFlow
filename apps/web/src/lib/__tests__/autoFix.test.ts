import { generateFixPlan, executeFix } from '../autoFix';
import type { Zone, POI, Route, ValidationCheck } from '@forgeflow/schemas';
import type { FixExecutor } from '../autoFix';

function makeZone(id: string, type: Zone['type'], x: number, y: number): Zone {
  return {
    id,
    type,
    label: id,
    shape: 'rectangle',
    position: { x, y },
    dimensions: { width: 100, height: 100 },
    rotation: 0,
    biomeId: null,
    metadata: {},
    createdAt: '',
    updatedAt: '',
  };
}

function makePOI(id: string, type: POI['type'], x: number, y: number, zoneId: string | null = null): POI {
  return {
    id,
    type,
    label: id,
    position: { x, y },
    zoneId,
    properties: {},
    createdAt: '',
    updatedAt: '',
  };
}

function makeRoute(id: string, src: string, tgt: string): Route {
  return {
    id,
    label: id,
    points: [],
    sourceZoneId: src,
    targetZoneId: tgt,
    sourceRouteId: null,
    targetRouteId: null,
    sourceAnchor: null,
    targetAnchor: null,
    color: '#fff',
    animated: false,
    createdAt: '',
    updatedAt: '',
  };
}

function makeCheck(
  type: ValidationCheck['type'],
  status: ValidationCheck['status'],
  severity: ValidationCheck['severity'],
  entityIds: string[],
): ValidationCheck {
  return { type, status, severity, message: 'test', details: '', affectedEntityIds: entityIds };
}

describe('generateFixPlan', () => {
  test('no fixes for passing checks', () => {
    const checks = [makeCheck('zone_connectivity', 'pass', 'error', ['z1'])];
    const plan = generateFixPlan(checks, {}, {}, {});
    expect(plan.fixes).toHaveLength(0);
    expect(plan.summary).toBe('No auto-fixes available');
  });

  test('generates connect fix for isolated zone', () => {
    const zones: Record<string, Zone> = {
      z1: makeZone('z1', 'spawn', 0, 0),
      z2: makeZone('z2', 'combat', 500, 500),
    };
    const routes: Record<string, Route> = {
      r1: makeRoute('r1', 'z1', 'z1'), // z1 connected to itself
    };
    const checks = [makeCheck('zone_connectivity', 'fail', 'error', ['z2'])];
    const plan = generateFixPlan(checks, zones, {}, routes);
    expect(plan.fixes.length).toBeGreaterThan(0);
    expect(plan.fixes[0].type).toBe('connect_zones');
  });

  test('generates remove duplicate fix', () => {
    const pois: Record<string, POI> = {
      p1: makePOI('p1', 'enemy_spawn', 100, 100, 'z1'),
      p2: makePOI('p2', 'enemy_spawn', 105, 102, 'z1'),
    };
    const checks = [makeCheck('enemy_density', 'warning', 'warning', ['p1', 'p2'])];
    const plan = generateFixPlan(checks, {}, pois, {});
    expect(plan.fixes.some((f) => f.type === 'remove_duplicate_poi')).toBe(true);
  });

  test('generates spawn distance fix', () => {
    const zones: Record<string, Zone> = {
      z1: makeZone('z1', 'spawn', 0, 0),
    };
    const pois: Record<string, POI> = {
      p1: makePOI('p1', 'enemy_spawn', 80, 80),
    };
    const checks = [makeCheck('spawn_safety', 'fail', 'warning', ['p1'])];
    const plan = generateFixPlan(checks, zones, pois, {});
    expect(plan.fixes.some((f) => f.type === 'adjust_spawn_distance')).toBe(true);
  });

  test('generates route fix', () => {
    const routes: Record<string, Route> = {
      r1: makeRoute('r1', 'missing-zone', 'other-missing'),
    };
    const checks = [makeCheck('route_optimization', 'fail', 'warning', ['r1'])];
    const plan = generateFixPlan(checks, {}, {}, routes);
    expect(plan.fixes.some((f) => f.type === 'remove_invalid_ref')).toBe(true);
  });

  test('summary reflects fix count', () => {
    const zones: Record<string, Zone> = {
      z1: makeZone('z1', 'spawn', 0, 0),
      z2: makeZone('z2', 'combat', 500, 0),
    };
    const checks = [makeCheck('zone_connectivity', 'fail', 'error', ['z2'])];
    const plan = generateFixPlan(checks, zones, {}, {});
    expect(plan.summary).toMatch(/\d+ fix/);
  });
});

describe('executeFix', () => {
  function mockExecutor(): FixExecutor & { calls: string[] } {
    const calls: string[] = [];
    return {
      calls,
      addRoute: () => calls.push('addRoute'),
      removePOI: () => calls.push('removePOI'),
      updatePOI: () => calls.push('updatePOI'),
      updateRoute: () => calls.push('updateRoute'),
      pushSnapshot: () => calls.push('pushSnapshot'),
    };
  }

  test('connect_zones creates route', () => {
    const exec = mockExecutor();
    const fix = {
      type: 'connect_zones' as const,
      label: 'test',
      description: 'test',
      affectedIds: ['z1', 'z2'],
      payload: { sourceZoneId: 'z1', targetZoneId: 'z2' },
    };
    expect(executeFix(fix, exec)).toBe(true);
    expect(exec.calls).toContain('pushSnapshot');
    expect(exec.calls).toContain('addRoute');
  });

  test('remove_duplicate_poi removes poi', () => {
    const exec = mockExecutor();
    const fix = {
      type: 'remove_duplicate_poi' as const,
      label: 'test',
      description: 'test',
      affectedIds: ['p1'],
      payload: { poiId: 'p1' },
    };
    expect(executeFix(fix, exec)).toBe(true);
    expect(exec.calls).toContain('removePOI');
  });

  test('adjust_spawn_distance updates poi', () => {
    const exec = mockExecutor();
    const fix = {
      type: 'adjust_spawn_distance' as const,
      label: 'test',
      description: 'test',
      affectedIds: ['p1'],
      payload: { poiId: 'p1', newPosition: { x: 300, y: 300 } },
    };
    expect(executeFix(fix, exec)).toBe(true);
    expect(exec.calls).toContain('updatePOI');
  });
});
