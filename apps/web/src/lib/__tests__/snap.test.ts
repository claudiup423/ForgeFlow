import {
  snapToGrid,
  findNearestEdgeSnap,
  findNearestCenterSnap,
  findNearestPOISnap,
  computeSnap,
  DEFAULT_SNAP_CONFIG,
} from '../snap';
import type { SnapEntity, SnapConfig } from '../snap';

describe('snapToGrid', () => {
  test('snaps to nearest grid point', () => {
    expect(snapToGrid({ x: 17, y: 45 }, 32)).toEqual({ x: 32, y: 32 });
  });

  test('already on grid stays put', () => {
    expect(snapToGrid({ x: 64, y: 96 }, 32)).toEqual({ x: 64, y: 96 });
  });

  test('negative coordinates', () => {
    const result = snapToGrid({ x: -17, y: -50 }, 32);
    expect(result.x).toBe(-32);
    expect(result.y).toBe(-64);
  });

  test('small grid size', () => {
    expect(snapToGrid({ x: 7, y: 13 }, 8)).toEqual({ x: 8, y: 16 });
  });
});

describe('findNearestEdgeSnap', () => {
  const entities: SnapEntity[] = [
    { id: 'a', x: 100, y: 100, width: 200, height: 150 },
    { id: 'b', x: 400, y: 200, width: 100, height: 100 },
  ];

  test('snaps to left edge', () => {
    const result = findNearestEdgeSnap({ x: 105, y: 150 }, entities, 15);
    expect(result).not.toBeNull();
    expect(result!.point.x).toBe(100);
    expect(result!.type).toBe('edge');
  });

  test('snaps to right edge', () => {
    const result = findNearestEdgeSnap({ x: 296, y: 150 }, entities, 15);
    expect(result).not.toBeNull();
    expect(result!.point.x).toBe(300); // 100 + 200
  });

  test('no snap if too far', () => {
    const result = findNearestEdgeSnap({ x: 350, y: 350 }, entities, 5);
    expect(result).toBeNull();
  });

  test('excludes entity by id', () => {
    const result = findNearestEdgeSnap({ x: 102, y: 150 }, entities, 15, 'a');
    // Entity 'a' excluded, so should not snap to its edge
    expect(result === null || result.sourceId !== 'a').toBe(true);
  });
});

describe('findNearestCenterSnap', () => {
  const entities: SnapEntity[] = [
    { id: 'a', x: 100, y: 100, width: 200, height: 100 },
  ];

  test('snaps to center X', () => {
    const result = findNearestCenterSnap({ x: 198, y: 50 }, entities, 10);
    expect(result).not.toBeNull();
    expect(result!.point.x).toBe(200); // center x of entity a
    expect(result!.type).toBe('center');
  });

  test('snaps to center Y', () => {
    const result = findNearestCenterSnap({ x: 50, y: 148 }, entities, 10);
    expect(result).not.toBeNull();
    expect(result!.point.y).toBe(150); // center y of entity a
  });

  test('no snap if too far', () => {
    const result = findNearestCenterSnap({ x: 50, y: 50 }, entities, 5);
    expect(result).toBeNull();
  });
});

describe('findNearestPOISnap', () => {
  const pois = [
    { id: 'p1', position: { x: 150, y: 200 } },
    { id: 'p2', position: { x: 300, y: 300 } },
  ];

  test('snaps to nearest POI', () => {
    const result = findNearestPOISnap({ x: 155, y: 198 }, pois, 20);
    expect(result).not.toBeNull();
    expect(result!.point).toEqual({ x: 150, y: 200 });
    expect(result!.type).toBe('poi');
  });

  test('no snap if too far', () => {
    const result = findNearestPOISnap({ x: 50, y: 50 }, pois, 10);
    expect(result).toBeNull();
  });
});

describe('computeSnap', () => {
  const entities: SnapEntity[] = [
    { id: 'a', x: 100, y: 100, width: 200, height: 100 },
  ];
  const pois = [{ id: 'p1', position: { x: 150, y: 200 } }];

  test('mode=none returns original point', () => {
    const config: SnapConfig = { mode: 'none', gridSize: 32, tolerance: 10 };
    const result = computeSnap({ x: 17, y: 45 }, config, entities, pois);
    expect(result.position).toEqual({ x: 17, y: 45 });
    expect(result.target).toBeNull();
  });

  test('mode=grid snaps to grid', () => {
    const config: SnapConfig = { mode: 'grid', gridSize: 32, tolerance: 10 };
    const result = computeSnap({ x: 17, y: 45 }, config, entities, pois);
    expect(result.position).toEqual({ x: 32, y: 32 });
    expect(result.target!.type).toBe('grid');
  });

  test('mode=center snaps to entity center when close', () => {
    const config: SnapConfig = { mode: 'center', gridSize: 32, tolerance: 10 };
    const result = computeSnap({ x: 198, y: 50 }, config, entities, pois);
    expect(result.position.x).toBe(200);
    expect(result.target!.type).toBe('center');
  });

  test('mode=center falls back to grid when far from entities', () => {
    const config: SnapConfig = { mode: 'center', gridSize: 32, tolerance: 10 };
    const result = computeSnap({ x: 17, y: 17 }, config, entities, pois);
    expect(result.position).toEqual({ x: 32, y: 32 });
    expect(result.target!.type).toBe('grid');
  });

  test('mode=edge snaps to entity edge when close', () => {
    const config: SnapConfig = { mode: 'edge', gridSize: 32, tolerance: 10 };
    const result = computeSnap({ x: 102, y: 130 }, config, entities, pois);
    expect(result.target!.type).toBe('edge');
  });

  test('default config is valid', () => {
    expect(DEFAULT_SNAP_CONFIG.mode).toBe('grid');
    expect(DEFAULT_SNAP_CONFIG.gridSize).toBe(32);
    expect(DEFAULT_SNAP_CONFIG.tolerance).toBe(10);
  });

  test('generates guides for center snap', () => {
    const config: SnapConfig = { mode: 'center', gridSize: 32, tolerance: 10 };
    const result = computeSnap({ x: 198, y: 50 }, config, entities, pois);
    expect(result.guides.length).toBeGreaterThan(0);
  });
});
