import {
  alignLeft,
  alignRight,
  alignTop,
  alignBottom,
  alignCenterH,
  alignCenterV,
  distributeH,
  distributeV,
  matchWidth,
  matchHeight,
  type AlignableEntity,
} from '../alignment';

function makeEntity(id: string, x: number, y: number, w: number, h: number): AlignableEntity {
  return { id, x, y, width: w, height: h };
}

describe('alignLeft', () => {
  test('aligns to leftmost edge', () => {
    const entities = [
      makeEntity('a', 100, 0, 50, 50),
      makeEntity('b', 200, 0, 50, 50),
      makeEntity('c', 50, 0, 50, 50),
    ];
    const result = alignLeft(entities);
    expect(result.every((r) => r.x === 50)).toBe(true);
  });

  test('returns empty for < 2 entities', () => {
    expect(alignLeft([makeEntity('a', 0, 0, 50, 50)])).toEqual([]);
  });
});

describe('alignRight', () => {
  test('aligns to rightmost edge', () => {
    const entities = [
      makeEntity('a', 100, 0, 50, 50),
      makeEntity('b', 200, 0, 80, 50),
    ];
    const result = alignRight(entities);
    // rightmost = 200 + 80 = 280
    expect(result.find((r) => r.id === 'a')!.x).toBe(230); // 280 - 50
    expect(result.find((r) => r.id === 'b')!.x).toBe(200); // 280 - 80
  });
});

describe('alignTop', () => {
  test('aligns to topmost edge', () => {
    const entities = [
      makeEntity('a', 0, 100, 50, 50),
      makeEntity('b', 0, 200, 50, 50),
    ];
    const result = alignTop(entities);
    expect(result.every((r) => r.y === 100)).toBe(true);
  });
});

describe('alignBottom', () => {
  test('aligns to bottommost edge', () => {
    const entities = [
      makeEntity('a', 0, 100, 50, 50),
      makeEntity('b', 0, 200, 50, 80),
    ];
    const result = alignBottom(entities);
    // bottom = 200 + 80 = 280
    expect(result.find((r) => r.id === 'a')!.y).toBe(230); // 280 - 50
    expect(result.find((r) => r.id === 'b')!.y).toBe(200); // 280 - 80
  });
});

describe('alignCenterH', () => {
  test('centers horizontally', () => {
    const entities = [
      makeEntity('a', 0, 0, 100, 50),
      makeEntity('b', 200, 0, 100, 50),
    ];
    const result = alignCenterH(entities);
    // centers: 50, 250 → avg = 150
    expect(result.find((r) => r.id === 'a')!.x).toBe(100); // 150 - 50
    expect(result.find((r) => r.id === 'b')!.x).toBe(100); // 150 - 50
  });
});

describe('alignCenterV', () => {
  test('centers vertically', () => {
    const entities = [
      makeEntity('a', 0, 0, 50, 100),
      makeEntity('b', 0, 200, 50, 100),
    ];
    const result = alignCenterV(entities);
    // centers: 50, 250 → avg = 150
    expect(result.find((r) => r.id === 'a')!.y).toBe(100);
    expect(result.find((r) => r.id === 'b')!.y).toBe(100);
  });
});

describe('distributeH', () => {
  test('distributes evenly horizontally', () => {
    const entities = [
      makeEntity('a', 0, 0, 50, 50),
      makeEntity('c', 200, 0, 50, 50),
      makeEntity('b', 50, 0, 50, 50),
    ];
    const result = distributeH(entities);
    // sorted by x: a(0), b(50), c(200)
    // span = 250, total width = 150, gap = 50
    expect(result[0].id).toBe('a');
    expect(result[0].x).toBe(0);
    expect(result[1].id).toBe('b');
    expect(result[1].x).toBe(100); // 0 + 50 + 50
    expect(result[2].id).toBe('c');
    expect(result[2].x).toBe(200); // 100 + 50 + 50
  });

  test('returns empty for < 3 entities', () => {
    expect(distributeH([
      makeEntity('a', 0, 0, 50, 50),
      makeEntity('b', 100, 0, 50, 50),
    ])).toEqual([]);
  });
});

describe('distributeV', () => {
  test('distributes evenly vertically', () => {
    const entities = [
      makeEntity('a', 0, 0, 50, 40),
      makeEntity('b', 0, 60, 50, 40),
      makeEntity('c', 0, 200, 50, 40),
    ];
    const result = distributeV(entities);
    // sorted by y: a(0), b(60), c(200)
    // span = 240, total height = 120, gap = 60
    expect(result[0].y).toBe(0);
    expect(result[1].y).toBe(100); // 0 + 40 + 60
    expect(result[2].y).toBe(200); // 100 + 40 + 60
  });
});

describe('matchWidth', () => {
  test('matches to widest', () => {
    const entities = [
      makeEntity('a', 0, 0, 50, 50),
      makeEntity('b', 0, 100, 200, 50),
    ];
    const result = matchWidth(entities);
    expect(result.every((r) => r.width === 200)).toBe(true);
  });
});

describe('matchHeight', () => {
  test('matches to tallest', () => {
    const entities = [
      makeEntity('a', 0, 0, 50, 50),
      makeEntity('b', 100, 0, 50, 150),
    ];
    const result = matchHeight(entities);
    expect(result.every((r) => r.height === 150)).toBe(true);
  });
});
