import {
  toMeters,
  fromMeters,
  toFeet,
  fromFeet,
  toSquareMeters,
  toSquareFeet,
  distance,
  realDistance,
  formatLength,
  formatArea,
  DEFAULT_UNIT_CONFIG,
  type UnitConfig,
} from '../units';

const metric: UnitConfig = { unitsPerMeter: 1, system: 'metric' };
const imperial: UnitConfig = { unitsPerMeter: 1, system: 'imperial' };
const unrealScale: UnitConfig = { unitsPerMeter: 100, system: 'metric' };

describe('toMeters / fromMeters', () => {
  test('1:1 scale', () => {
    expect(toMeters(100, metric)).toBe(100);
    expect(fromMeters(100, metric)).toBe(100);
  });

  test('Unreal scale (100 units = 1 meter)', () => {
    expect(toMeters(100, unrealScale)).toBe(1);
    expect(fromMeters(1, unrealScale)).toBe(100);
  });

  test('round-trip preserves value', () => {
    const value = 42.5;
    expect(fromMeters(toMeters(value, unrealScale), unrealScale)).toBeCloseTo(value);
  });
});

describe('toFeet / fromFeet', () => {
  test('1 meter ≈ 3.28084 feet', () => {
    expect(toFeet(1, metric)).toBeCloseTo(3.28084, 4);
  });

  test('round-trip preserves value', () => {
    const value = 10;
    expect(fromFeet(toFeet(value, metric), metric)).toBeCloseTo(value);
  });
});

describe('area conversions', () => {
  test('toSquareMeters at 1:1', () => {
    expect(toSquareMeters(100, metric)).toBe(100);
  });

  test('toSquareMeters at Unreal scale', () => {
    // 100x100 editor units = 1m x 1m = 1 sq meter
    expect(toSquareMeters(10000, unrealScale)).toBeCloseTo(1);
  });

  test('toSquareFeet', () => {
    // 1 sq meter ≈ 10.7639 sq feet
    expect(toSquareFeet(1, metric)).toBeCloseTo(10.7639, 3);
  });
});

describe('distance', () => {
  test('horizontal distance', () => {
    expect(distance(0, 0, 3, 4)).toBe(5);
  });

  test('zero distance', () => {
    expect(distance(5, 5, 5, 5)).toBe(0);
  });
});

describe('realDistance', () => {
  test('metric system returns meters', () => {
    expect(realDistance(0, 0, 100, 0, metric)).toBe(100);
  });

  test('imperial system returns feet', () => {
    expect(realDistance(0, 0, 1, 0, imperial)).toBeCloseTo(3.28084, 4);
  });

  test('Unreal scale 100 units = 1 meter', () => {
    expect(realDistance(0, 0, 100, 0, unrealScale)).toBeCloseTo(1);
  });
});

describe('formatLength', () => {
  test('meters', () => {
    expect(formatLength(50, metric)).toBe('50.0 m');
  });

  test('kilometers', () => {
    expect(formatLength(1500, metric)).toBe('1.5 km');
  });

  test('centimeters', () => {
    expect(formatLength(0.5, metric)).toBe('50.0 cm');
  });

  test('feet', () => {
    expect(formatLength(1, imperial)).toMatch(/ft$/);
  });

  test('miles', () => {
    // 5280 feet = 1 mile; 1 unit = 1m = 3.28ft → need ~1609 units for 1 mile
    expect(formatLength(1610, imperial)).toMatch(/mi$/);
  });
});

describe('formatArea', () => {
  test('square meters', () => {
    expect(formatArea(200, metric)).toBe('200.0 m²');
  });

  test('square kilometers', () => {
    expect(formatArea(2_000_000, metric)).toBe('2.0 km²');
  });

  test('square feet', () => {
    expect(formatArea(1, imperial)).toMatch(/ft²$/);
  });

  test('acres', () => {
    // 1 acre ≈ 43560 sq ft; 1 sq meter ≈ 10.7639 sq ft
    // Need about 4047 sq meters for 1 acre
    expect(formatArea(5000, imperial)).toMatch(/ac$/);
  });
});

describe('DEFAULT_UNIT_CONFIG', () => {
  test('defaults to metric 1:1', () => {
    expect(DEFAULT_UNIT_CONFIG.unitsPerMeter).toBe(1);
    expect(DEFAULT_UNIT_CONFIG.system).toBe('metric');
  });
});
