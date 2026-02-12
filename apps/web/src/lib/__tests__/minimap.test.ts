import {
  computeMinimapBounds,
  worldToMinimap,
  minimapToWorld,
  computeMinimapViewport,
} from '../minimap';

describe('computeMinimapBounds', () => {
  test('empty entities returns default bounds', () => {
    const bounds = computeMinimapBounds([], 200);
    expect(bounds.mapWidth).toBe(200);
    expect(bounds.scale).toBeCloseTo(200 / 1000);
  });

  test('computes bounds from entities', () => {
    const entities = [
      { x: 0, y: 0, width: 100, height: 100 },
      { x: 500, y: 300, width: 100, height: 100 },
    ];
    const bounds = computeMinimapBounds(entities, 200, 0);
    expect(bounds.worldMinX).toBe(0);
    expect(bounds.worldMinY).toBe(0);
    expect(bounds.worldMaxX).toBe(600);
    expect(bounds.worldMaxY).toBe(400);
  });

  test('applies padding', () => {
    const entities = [{ x: 100, y: 100, width: 200, height: 200 }];
    const bounds = computeMinimapBounds(entities, 200, 50);
    expect(bounds.worldMinX).toBe(50); // 100 - 50
    expect(bounds.worldMinY).toBe(50);
    expect(bounds.worldMaxX).toBe(350); // 300 + 50
    expect(bounds.worldMaxY).toBe(350);
  });

  test('maintains aspect ratio', () => {
    const entities = [{ x: 0, y: 0, width: 1000, height: 500 }];
    const bounds = computeMinimapBounds(entities, 200, 0);
    // Width > height, so mapWidth = 200, mapHeight = 100
    expect(bounds.mapWidth).toBe(200);
    expect(bounds.mapHeight).toBe(100);
  });
});

describe('worldToMinimap / minimapToWorld', () => {
  const bounds = computeMinimapBounds(
    [{ x: 0, y: 0, width: 1000, height: 1000 }],
    200,
    0,
  );

  test('world origin maps to minimap origin', () => {
    const pt = worldToMinimap(0, 0, bounds);
    expect(pt.x).toBeCloseTo(0);
    expect(pt.y).toBeCloseTo(0);
  });

  test('world max maps to minimap max', () => {
    const pt = worldToMinimap(1000, 1000, bounds);
    expect(pt.x).toBeCloseTo(200);
    expect(pt.y).toBeCloseTo(200);
  });

  test('round-trip preserves coordinates', () => {
    const worldPt = { x: 500, y: 300 };
    const mapPt = worldToMinimap(worldPt.x, worldPt.y, bounds);
    const roundTrip = minimapToWorld(mapPt.x, mapPt.y, bounds);
    expect(roundTrip.x).toBeCloseTo(worldPt.x, 1);
    expect(roundTrip.y).toBeCloseTo(worldPt.y, 1);
  });
});

describe('computeMinimapViewport', () => {
  const bounds = computeMinimapBounds(
    [{ x: 0, y: 0, width: 2000, height: 2000 }],
    200,
    0,
  );

  test('zoom=1 pan=0', () => {
    const vp = computeMinimapViewport(1920, 1080, 1, { x: 0, y: 0 }, bounds);
    expect(vp.x).toBeCloseTo(0);
    expect(vp.y).toBeCloseTo(0);
    expect(vp.width).toBeGreaterThan(0);
    expect(vp.height).toBeGreaterThan(0);
  });

  test('zooming in shrinks viewport rect', () => {
    const vp1 = computeMinimapViewport(1920, 1080, 1, { x: 0, y: 0 }, bounds);
    const vp2 = computeMinimapViewport(1920, 1080, 2, { x: 0, y: 0 }, bounds);
    expect(vp2.width).toBeLessThan(vp1.width);
    expect(vp2.height).toBeLessThan(vp1.height);
  });

  test('panning moves viewport rect', () => {
    const vp1 = computeMinimapViewport(1920, 1080, 1, { x: 0, y: 0 }, bounds);
    const vp2 = computeMinimapViewport(1920, 1080, 1, { x: -500, y: -500 }, bounds);
    expect(vp2.x).toBeGreaterThan(vp1.x);
    expect(vp2.y).toBeGreaterThan(vp1.y);
  });
});
