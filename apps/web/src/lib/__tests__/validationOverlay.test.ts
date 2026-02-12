import {
  buildHighlightMap,
  getHighlightColor,
  getHighlightTooltip,
  countBySeverity,
  SEVERITY_COLORS,
} from '../validationOverlay';
import type { ValidationCheck } from '@forgeflow/schemas';

function makeCheck(
  type: ValidationCheck['type'],
  status: ValidationCheck['status'],
  severity: ValidationCheck['severity'],
  entityIds: string[],
  message: string = 'test',
): ValidationCheck {
  return {
    type,
    status,
    severity,
    message,
    details: '',
    affectedEntityIds: entityIds,
  };
}

describe('buildHighlightMap', () => {
  test('passing checks produce no highlights', () => {
    const checks = [makeCheck('zone_connectivity', 'pass', 'error', ['z1'])];
    const map = buildHighlightMap(checks);
    expect(map.size).toBe(0);
  });

  test('failing check highlights affected entities', () => {
    const checks = [makeCheck('zone_connectivity', 'fail', 'error', ['z1', 'z2'])];
    const map = buildHighlightMap(checks);
    expect(map.size).toBe(2);
    expect(map.get('z1')!.severity).toBe('error');
    expect(map.get('z2')!.severity).toBe('error');
  });

  test('higher severity wins when entity has multiple issues', () => {
    const checks = [
      makeCheck('enemy_density', 'warning', 'warning', ['z1'], 'density warning'),
      makeCheck('zone_connectivity', 'fail', 'error', ['z1'], 'connectivity error'),
    ];
    const map = buildHighlightMap(checks);
    expect(map.get('z1')!.severity).toBe('error');
    expect(map.get('z1')!.message).toBe('connectivity error');
  });

  test('lower severity does not override higher', () => {
    const checks = [
      makeCheck('zone_connectivity', 'fail', 'error', ['z1'], 'error msg'),
      makeCheck('enemy_density', 'warning', 'info', ['z1'], 'info msg'),
    ];
    const map = buildHighlightMap(checks);
    expect(map.get('z1')!.severity).toBe('error');
  });

  test('warning check creates highlight', () => {
    const checks = [makeCheck('spawn_safety', 'warning', 'warning', ['z1'])];
    const map = buildHighlightMap(checks);
    expect(map.get('z1')!.severity).toBe('warning');
  });
});

describe('getHighlightColor', () => {
  test('returns color for highlighted entity', () => {
    const map = buildHighlightMap([
      makeCheck('zone_connectivity', 'fail', 'error', ['z1']),
    ]);
    expect(getHighlightColor('z1', map)).toBe(SEVERITY_COLORS.error);
  });

  test('returns null for non-highlighted entity', () => {
    const map = buildHighlightMap([]);
    expect(getHighlightColor('z1', map)).toBeNull();
  });
});

describe('getHighlightTooltip', () => {
  test('returns message for highlighted entity', () => {
    const map = buildHighlightMap([
      makeCheck('zone_connectivity', 'fail', 'error', ['z1'], 'Zone is isolated'),
    ]);
    expect(getHighlightTooltip('z1', map)).toBe('Zone is isolated');
  });

  test('returns null for non-highlighted', () => {
    expect(getHighlightTooltip('z1', new Map())).toBeNull();
  });
});

describe('countBySeverity', () => {
  test('counts highlights by severity', () => {
    const map = buildHighlightMap([
      makeCheck('zone_connectivity', 'fail', 'error', ['z1', 'z2']),
      makeCheck('enemy_density', 'warning', 'warning', ['z3']),
      makeCheck('spawn_safety', 'fail', 'info', ['z4']),
    ]);
    const counts = countBySeverity(map);
    expect(counts.error).toBe(2);
    expect(counts.warning).toBe(1);
    expect(counts.info).toBe(1);
  });

  test('empty map returns all zeros', () => {
    const counts = countBySeverity(new Map());
    expect(counts.error).toBe(0);
    expect(counts.warning).toBe(0);
    expect(counts.info).toBe(0);
  });
});
