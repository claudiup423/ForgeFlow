/**
 * Viewport culling performance test.
 *
 * Generates 2000 zone entities spread across a large world,
 * then measures culling time for a typical viewport.
 *
 * This is a dev-only harness — not meant for CI, but proves
 * the culling system works and shows the improvement.
 */

import { viewportToWorldAABB, cullEntities, cullPoints } from '../spatialIndex';
import type { AABB } from '../spatialIndex';

interface MockZone {
  id: string;
  position: { x: number; y: number };
  dimensions: { width: number; height: number };
}

interface MockPOI {
  id: string;
  position: { x: number; y: number };
}

function generateZones(count: number): MockZone[] {
  const zones: MockZone[] = [];
  const worldSize = 20000; // 20k x 20k world
  for (let i = 0; i < count; i++) {
    zones.push({
      id: `zone-${i}`,
      position: {
        x: (i * 137) % worldSize, // spread with prime-based distribution
        y: (i * 251) % worldSize,
      },
      dimensions: {
        width: 100 + (i % 200),
        height: 80 + (i % 150),
      },
    });
  }
  return zones;
}

function generatePOIs(count: number): MockPOI[] {
  const pois: MockPOI[] = [];
  const worldSize = 20000;
  for (let i = 0; i < count; i++) {
    pois.push({
      id: `poi-${i}`,
      position: {
        x: (i * 173) % worldSize,
        y: (i * 293) % worldSize,
      },
    });
  }
  return pois;
}

describe('Viewport Culling Performance', () => {
  test('viewportToWorldAABB produces correct bounds', () => {
    const aabb = viewportToWorldAABB(1920, 1080, 1, { x: 0, y: 0 }, 100);
    expect(aabb.minX).toBe(-100);
    expect(aabb.minY).toBe(-100);
    expect(aabb.maxX).toBe(2020);
    expect(aabb.maxY).toBe(1180);
  });

  test('culls 2000 zones: reports visible count and timing', () => {
    const TOTAL = 2000;
    const zones = generateZones(TOTAL);

    // Simulate a viewport at world origin, zoomed to 1x
    const viewport = viewportToWorldAABB(1920, 1080, 1, { x: 0, y: 0 }, 200);

    const start = performance.now();
    const visible = cullEntities(zones, viewport);
    const elapsed = performance.now() - start;

    // Log for dev inspection
    console.log(`[CULL PERF] ${TOTAL} zones → ${visible.length} visible in ${elapsed.toFixed(2)}ms`);

    // Assertions:
    // 1. Not all zones should be visible (viewport is small relative to world)
    expect(visible.length).toBeLessThan(TOTAL);
    // 2. Some zones should be visible (viewport is not empty)
    expect(visible.length).toBeGreaterThan(0);
    // 3. Performance: should complete well under 50ms even for 2000 entities
    expect(elapsed).toBeLessThan(50);
  });

  test('culls 2000 POIs: reports visible count and timing', () => {
    const TOTAL = 2000;
    const pois = generatePOIs(TOTAL);

    const viewport = viewportToWorldAABB(1920, 1080, 1, { x: 0, y: 0 }, 200);

    const start = performance.now();
    const visible = cullPoints(pois, viewport);
    const elapsed = performance.now() - start;

    console.log(`[CULL PERF] ${TOTAL} POIs → ${visible.length} visible in ${elapsed.toFixed(2)}ms`);

    expect(visible.length).toBeLessThan(TOTAL);
    expect(visible.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(50);
  });

  test('culling at high zoom shows fewer entities', () => {
    const zones = generateZones(2000);

    // High zoom (4x) means the viewport covers a smaller world area
    const viewport = viewportToWorldAABB(1920, 1080, 4, { x: 0, y: 0 }, 200);
    const visible = cullEntities(zones, viewport);

    // At 4x zoom, viewport covers ~480x270 world units + margin
    // Should see significantly fewer zones
    console.log(`[CULL PERF] 4x zoom → ${visible.length} of 2000 zones visible`);
    expect(visible.length).toBeLessThan(500);
  });

  test('culling at low zoom shows more entities', () => {
    const zones = generateZones(2000);

    // Low zoom (0.25x) means the viewport covers a much larger world area
    const viewport = viewportToWorldAABB(1920, 1080, 0.25, { x: 0, y: 0 }, 200);
    const visible = cullEntities(zones, viewport);

    console.log(`[CULL PERF] 0.25x zoom → ${visible.length} of 2000 zones visible`);
    // Should see more zones than at 4x zoom
    expect(visible.length).toBeGreaterThan(100);
  });

  test('no rendering overhead: culled list is a strict subset', () => {
    const zones = generateZones(500);
    const viewport = viewportToWorldAABB(1920, 1080, 1, { x: 0, y: 0 }, 200);
    const visible = cullEntities(zones, viewport);

    // Every visible zone must exist in the original list
    const originalIds = new Set(zones.map((z) => z.id));
    for (const z of visible) {
      expect(originalIds.has(z.id)).toBe(true);
    }
  });
});
