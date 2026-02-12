import {
  computeZoneArea,
  computeZoneCountByType,
  computeAreaCoverageByType,
  computeEnemyDensityByZone,
  computeConnectivityScore,
  computeLevelBounds,
  computeLevelMetrics,
} from '../metrics';
import type { Zone, POI, Route } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeZone(overrides: Partial<Zone> & { id: string; type: Zone['type'] }): Zone {
  return {
    label: 'Zone',
    shape: 'rectangle',
    position: { x: 0, y: 0 },
    dimensions: { width: 100, height: 100 },
    rotation: 0,
    biomeId: null,
    metadata: {},
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

function makePOI(overrides: Partial<POI> & { id: string }): POI {
  return {
    type: 'enemy_spawn',
    label: 'POI',
    position: { x: 0, y: 0 },
    zoneId: null,
    properties: {},
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

function makeRoute(overrides: Partial<Route> & { id: string }): Route {
  return {
    label: 'Route',
    points: [],
    sourceZoneId: null,
    targetZoneId: null,
    sourceRouteId: null,
    targetRouteId: null,
    sourceAnchor: null,
    targetAnchor: null,
    color: '#06B6D4',
    animated: false,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('computeZoneArea', () => {
  test('rectangle area', () => {
    const zone = makeZone({ id: 'z1', type: 'combat', dimensions: { width: 200, height: 100 } });
    expect(computeZoneArea(zone)).toBe(20000);
  });

  test('circle area', () => {
    const zone = makeZone({ id: 'z1', type: 'combat', shape: 'circle', radius: 50 });
    expect(computeZoneArea(zone)).toBeCloseTo(Math.PI * 50 * 50);
  });
});

describe('computeZoneCountByType', () => {
  test('counts zones by type', () => {
    const zones = [
      makeZone({ id: 'z1', type: 'combat' }),
      makeZone({ id: 'z2', type: 'combat' }),
      makeZone({ id: 'z3', type: 'spawn' }),
    ];
    const result = computeZoneCountByType(zones);
    expect(result).toEqual([
      { type: 'combat', count: 2 },
      { type: 'spawn', count: 1 },
    ]);
  });

  test('empty zones', () => {
    expect(computeZoneCountByType([])).toEqual([]);
  });
});

describe('computeAreaCoverageByType', () => {
  test('computes area percentages', () => {
    const zones = [
      makeZone({ id: 'z1', type: 'combat', dimensions: { width: 100, height: 100 } }),
      makeZone({ id: 'z2', type: 'spawn', dimensions: { width: 100, height: 100 } }),
    ];
    const result = computeAreaCoverageByType(zones);
    expect(result).toHaveLength(2);
    expect(result[0].percentage).toBe(50);
    expect(result[1].percentage).toBe(50);
  });
});

describe('computeEnemyDensityByZone', () => {
  test('computes enemy density', () => {
    const zones = [
      makeZone({ id: 'z1', type: 'combat', dimensions: { width: 100, height: 100 } }),
    ];
    const pois = [
      makePOI({ id: 'p1', type: 'enemy_spawn', zoneId: 'z1' }),
      makePOI({ id: 'p2', type: 'enemy_spawn', zoneId: 'z1' }),
      makePOI({ id: 'p3', type: 'chest', zoneId: 'z1' }), // not an enemy
    ];
    const result = computeEnemyDensityByZone(zones, pois);
    expect(result).toHaveLength(1);
    expect(result[0].enemyCount).toBe(2);
    expect(result[0].area).toBe(10000);
  });

  test('excludes zones with no enemies', () => {
    const zones = [makeZone({ id: 'z1', type: 'safe' })];
    const pois = [makePOI({ id: 'p1', type: 'chest', zoneId: 'z1' })];
    expect(computeEnemyDensityByZone(zones, pois)).toHaveLength(0);
  });
});

describe('computeConnectivityScore', () => {
  test('fully connected = 100', () => {
    const zones = [
      makeZone({ id: 'z1', type: 'spawn' }),
      makeZone({ id: 'z2', type: 'combat' }),
    ];
    const routes = [
      makeRoute({ id: 'r1', sourceZoneId: 'z1', targetZoneId: 'z2' }),
    ];
    expect(computeConnectivityScore(zones, routes)).toBe(100);
  });

  test('disconnected zones < 100', () => {
    const zones = [
      makeZone({ id: 'z1', type: 'spawn' }),
      makeZone({ id: 'z2', type: 'combat' }),
      makeZone({ id: 'z3', type: 'boss' }),
    ];
    const routes = [
      makeRoute({ id: 'r1', sourceZoneId: 'z1', targetZoneId: 'z2' }),
    ];
    // z3 is disconnected: 2/3 reachable = 67
    expect(computeConnectivityScore(zones, routes)).toBe(67);
  });

  test('single zone = 100', () => {
    expect(computeConnectivityScore([makeZone({ id: 'z1', type: 'spawn' })], [])).toBe(100);
  });

  test('no zones = 100', () => {
    expect(computeConnectivityScore([], [])).toBe(100);
  });
});

describe('computeLevelBounds', () => {
  test('computes bounding box', () => {
    const zones = [
      makeZone({ id: 'z1', type: 'spawn', position: { x: 100, y: 50 }, dimensions: { width: 200, height: 100 } }),
      makeZone({ id: 'z2', type: 'combat', position: { x: 400, y: 200 }, dimensions: { width: 100, height: 150 } }),
    ];
    const bounds = computeLevelBounds(zones);
    expect(bounds.minX).toBe(100);
    expect(bounds.minY).toBe(50);
    expect(bounds.maxX).toBe(500);
    expect(bounds.maxY).toBe(350);
    expect(bounds.width).toBe(400);
    expect(bounds.height).toBe(300);
  });

  test('empty zones', () => {
    const bounds = computeLevelBounds([]);
    expect(bounds.width).toBe(0);
    expect(bounds.height).toBe(0);
  });

  test('circle zones', () => {
    const zones = [
      makeZone({ id: 'z1', type: 'combat', shape: 'circle', position: { x: 100, y: 100 }, radius: 50, dimensions: { width: 100, height: 100 } }),
    ];
    const bounds = computeLevelBounds(zones);
    expect(bounds.minX).toBe(50);
    expect(bounds.minY).toBe(50);
    expect(bounds.maxX).toBe(150);
    expect(bounds.maxY).toBe(150);
  });
});

describe('computeLevelMetrics', () => {
  test('computes full metrics', () => {
    const zones: Record<string, Zone> = {
      z1: makeZone({ id: 'z1', type: 'combat', dimensions: { width: 200, height: 200 } }),
      z2: makeZone({ id: 'z2', type: 'spawn', position: { x: 300, y: 0 }, dimensions: { width: 100, height: 100 } }),
    };
    const pois: Record<string, POI> = {
      p1: makePOI({ id: 'p1', type: 'enemy_spawn', zoneId: 'z1' }),
    };
    const routes: Record<string, Route> = {
      r1: makeRoute({ id: 'r1', sourceZoneId: 'z1', targetZoneId: 'z2' }),
    };

    const metrics = computeLevelMetrics(zones, pois, routes);

    expect(metrics.zoneCount).toBe(2);
    expect(metrics.poiCount).toBe(1);
    expect(metrics.routeCount).toBe(1);
    expect(metrics.connectivityScore).toBe(100);
    expect(metrics.totalArea).toBe(50000); // 200*200 + 100*100
    expect(metrics.zoneCountByType).toHaveLength(2);
    expect(metrics.levelBounds.width).toBe(400); // 0 to 400
  });
});
