import {
  SpatialGrid,
  aabbOverlap,
  viewportToWorldAABB,
  cullEntities,
  cullPoints,
} from '../spatialIndex';
import type { AABB } from '../spatialIndex';

describe('aabbOverlap', () => {
  test('overlapping boxes return true', () => {
    const a: AABB = { minX: 0, minY: 0, maxX: 100, maxY: 100 };
    const b: AABB = { minX: 50, minY: 50, maxX: 150, maxY: 150 };
    expect(aabbOverlap(a, b)).toBe(true);
  });

  test('non-overlapping boxes return false', () => {
    const a: AABB = { minX: 0, minY: 0, maxX: 100, maxY: 100 };
    const b: AABB = { minX: 200, minY: 200, maxX: 300, maxY: 300 };
    expect(aabbOverlap(a, b)).toBe(false);
  });

  test('touching edges are considered overlapping', () => {
    const a: AABB = { minX: 0, minY: 0, maxX: 100, maxY: 100 };
    const b: AABB = { minX: 100, minY: 0, maxX: 200, maxY: 100 };
    expect(aabbOverlap(a, b)).toBe(true);
  });

  test('contained box overlaps', () => {
    const outer: AABB = { minX: 0, minY: 0, maxX: 200, maxY: 200 };
    const inner: AABB = { minX: 50, minY: 50, maxX: 100, maxY: 100 };
    expect(aabbOverlap(outer, inner)).toBe(true);
  });
});

describe('SpatialGrid', () => {
  test('insert and query', () => {
    const grid = new SpatialGrid(100);
    grid.insert('a', { minX: 0, minY: 0, maxX: 50, maxY: 50 });
    grid.insert('b', { minX: 200, minY: 200, maxX: 250, maxY: 250 });

    const result = grid.query({ minX: 0, minY: 0, maxX: 100, maxY: 100 });
    expect(result).toContain('a');
    expect(result).not.toContain('b');
  });

  test('query finds entities in overlapping cells', () => {
    const grid = new SpatialGrid(100);
    grid.insert('a', { minX: 90, minY: 90, maxX: 110, maxY: 110 }); // spans 2 cells

    const result = grid.query({ minX: 100, minY: 100, maxX: 200, maxY: 200 });
    expect(result).toContain('a');
  });

  test('remove stops finding entity', () => {
    const grid = new SpatialGrid(100);
    grid.insert('a', { minX: 0, minY: 0, maxX: 50, maxY: 50 });
    grid.remove('a');

    const result = grid.query({ minX: 0, minY: 0, maxX: 100, maxY: 100 });
    expect(result).not.toContain('a');
  });

  test('update (re-insert) moves entity', () => {
    const grid = new SpatialGrid(100);
    grid.insert('a', { minX: 0, minY: 0, maxX: 50, maxY: 50 });
    grid.insert('a', { minX: 500, minY: 500, maxX: 550, maxY: 550 }); // re-insert

    expect(grid.query({ minX: 0, minY: 0, maxX: 100, maxY: 100 })).not.toContain('a');
    expect(grid.query({ minX: 400, minY: 400, maxX: 600, maxY: 600 })).toContain('a');
  });

  test('size tracks entries', () => {
    const grid = new SpatialGrid(100);
    expect(grid.size).toBe(0);
    grid.insert('a', { minX: 0, minY: 0, maxX: 50, maxY: 50 });
    expect(grid.size).toBe(1);
    grid.insert('b', { minX: 100, minY: 100, maxX: 150, maxY: 150 });
    expect(grid.size).toBe(2);
    grid.remove('a');
    expect(grid.size).toBe(1);
  });

  test('clear removes all', () => {
    const grid = new SpatialGrid(100);
    grid.insert('a', { minX: 0, minY: 0, maxX: 50, maxY: 50 });
    grid.insert('b', { minX: 100, minY: 100, maxX: 150, maxY: 150 });
    grid.clear();
    expect(grid.size).toBe(0);
    expect(grid.query({ minX: -1000, minY: -1000, maxX: 1000, maxY: 1000 })).toEqual([]);
  });

  test('handles large number of entities', () => {
    const grid = new SpatialGrid(256);
    for (let i = 0; i < 1000; i++) {
      const x = (i % 50) * 100;
      const y = Math.floor(i / 50) * 100;
      grid.insert(`e${i}`, { minX: x, minY: y, maxX: x + 80, maxY: y + 80 });
    }
    expect(grid.size).toBe(1000);

    // Query a small viewport
    const result = grid.query({ minX: 0, minY: 0, maxX: 300, maxY: 300 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.length).toBeLessThan(1000);
  });
});

describe('viewportToWorldAABB', () => {
  test('at zoom=1 pan=0', () => {
    const vp = viewportToWorldAABB(1920, 1080, 1, { x: 0, y: 0 }, 0);
    expect(vp.minX).toBeCloseTo(0);
    expect(vp.minY).toBeCloseTo(0);
    expect(vp.maxX).toBe(1920);
    expect(vp.maxY).toBe(1080);
  });

  test('at zoom=2', () => {
    const vp = viewportToWorldAABB(1920, 1080, 2, { x: 0, y: 0 }, 0);
    expect(vp.maxX).toBe(960);
    expect(vp.maxY).toBe(540);
  });

  test('with pan offset', () => {
    const vp = viewportToWorldAABB(1920, 1080, 1, { x: 100, y: 200 }, 0);
    expect(vp.minX).toBe(-100);
    expect(vp.minY).toBe(-200);
  });

  test('with margin', () => {
    const vp = viewportToWorldAABB(1920, 1080, 1, { x: 0, y: 0 }, 100);
    expect(vp.minX).toBe(-100);
    expect(vp.minY).toBe(-100);
    expect(vp.maxX).toBe(2020);
    expect(vp.maxY).toBe(1180);
  });
});

describe('cullEntities', () => {
  const makeZone = (id: string, x: number, y: number) => ({
    id,
    position: { x, y },
    dimensions: { width: 100, height: 100 },
  });

  test('culls entities outside viewport', () => {
    const zones = [
      makeZone('a', 0, 0),
      makeZone('b', 500, 500),
      makeZone('c', 2000, 2000), // outside
    ];
    const viewport: AABB = { minX: -100, minY: -100, maxX: 700, maxY: 700 };
    const visible = cullEntities(zones, viewport);
    expect(visible.map((z) => z.id)).toContain('a');
    expect(visible.map((z) => z.id)).toContain('b');
    expect(visible.map((z) => z.id)).not.toContain('c');
  });
});

describe('cullPoints', () => {
  test('culls points outside viewport', () => {
    const pois = [
      { id: 'p1', position: { x: 100, y: 100 } },
      { id: 'p2', position: { x: 5000, y: 5000 } },
    ];
    const viewport: AABB = { minX: 0, minY: 0, maxX: 500, maxY: 500 };
    const visible = cullPoints(pois, viewport);
    expect(visible.map((p) => p.id)).toEqual(['p1']);
  });
});
