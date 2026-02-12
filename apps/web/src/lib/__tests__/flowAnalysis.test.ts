import {
  buildAdjacency,
  bfsReachable,
  detectCycles,
  countComponents,
  analyzeFlow,
  exportNavGraph,
} from '../flowAnalysis';
import type { Zone, Route } from '@forgeflow/schemas';

function makeZone(id: string, type: Zone['type'], label?: string): Zone {
  return {
    id,
    type,
    label: label ?? id,
    shape: 'rectangle',
    position: { x: 0, y: 0 },
    dimensions: { width: 100, height: 100 },
    rotation: 0,
    biomeId: null,
    metadata: {},
    createdAt: '',
    updatedAt: '',
  };
}

function makeRoute(id: string, source: string, target: string): Route {
  return {
    id,
    label: `${source}->${target}`,
    points: [],
    sourceZoneId: source,
    targetZoneId: target,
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

describe('buildAdjacency', () => {
  test('builds directed adjacency lists', () => {
    const zones = [makeZone('A', 'spawn'), makeZone('B', 'combat'), makeZone('C', 'boss')];
    const routes = [makeRoute('r1', 'A', 'B'), makeRoute('r2', 'B', 'C')];
    const { adj, reverseAdj, edgeMap } = buildAdjacency(zones, routes);

    expect(adj['A']?.has('B')).toBe(true);
    expect(adj['B']?.has('C')).toBe(true);
    expect(adj['A']?.has('C')).toBe(false);
    expect(reverseAdj['C']?.has('B')).toBe(true);
    expect(edgeMap).toHaveLength(2);
  });
});

describe('bfsReachable', () => {
  test('finds all reachable nodes', () => {
    const adj: Record<string, Set<string>> = {
      A: new Set(['B']),
      B: new Set(['C']),
      C: new Set(),
      D: new Set(), // isolated
    };
    const reachable = bfsReachable(['A'], adj);
    expect(reachable.has('A')).toBe(true);
    expect(reachable.has('B')).toBe(true);
    expect(reachable.has('C')).toBe(true);
    expect(reachable.has('D')).toBe(false);
  });

  test('handles empty start', () => {
    expect(bfsReachable([], {}).size).toBe(0);
  });
});

describe('detectCycles', () => {
  test('detects a simple cycle', () => {
    const adj: Record<string, Set<string>> = {
      A: new Set(['B']),
      B: new Set(['C']),
      C: new Set(['A']),
    };
    const cycles = detectCycles(['A', 'B', 'C'], adj);
    expect(cycles.length).toBeGreaterThanOrEqual(1);
    expect(cycles[0]).toContain('A');
  });

  test('no cycles in DAG', () => {
    const adj: Record<string, Set<string>> = {
      A: new Set(['B']),
      B: new Set(['C']),
      C: new Set(),
    };
    expect(detectCycles(['A', 'B', 'C'], adj)).toEqual([]);
  });
});

describe('countComponents', () => {
  test('counts connected components', () => {
    const adj: Record<string, Set<string>> = {
      A: new Set(['B']),
      B: new Set(),
      C: new Set(['D']),
      D: new Set(),
    };
    const rev: Record<string, Set<string>> = {
      A: new Set(),
      B: new Set(['A']),
      C: new Set(),
      D: new Set(['C']),
    };
    expect(countComponents(['A', 'B', 'C', 'D'], adj, rev)).toBe(2);
  });

  test('single component', () => {
    const adj: Record<string, Set<string>> = {
      A: new Set(['B']),
      B: new Set(['C']),
      C: new Set(),
    };
    const rev: Record<string, Set<string>> = {
      A: new Set(),
      B: new Set(['A']),
      C: new Set(['B']),
    };
    expect(countComponents(['A', 'B', 'C'], adj, rev)).toBe(1);
  });
});

describe('analyzeFlow', () => {
  test('identifies dead ends and entry points', () => {
    const zones = [
      makeZone('A', 'spawn'),
      makeZone('B', 'combat'),
      makeZone('C', 'boss'),
    ];
    const routes = [makeRoute('r1', 'A', 'B'), makeRoute('r2', 'B', 'C')];
    const result = analyzeFlow(zones, routes);

    expect(result.noIncoming).toContain('A'); // no route leads to A
    expect(result.noOutgoing).toContain('C'); // C has no outgoing
    expect(result.isolated).toEqual([]); // all reachable from spawn
    expect(result.componentCount).toBe(1);
  });

  test('detects isolated zones', () => {
    const zones = [
      makeZone('A', 'spawn'),
      makeZone('B', 'combat'),
      makeZone('D', 'loot'), // no routes at all
    ];
    const routes = [makeRoute('r1', 'A', 'B')];
    const result = analyzeFlow(zones, routes);

    expect(result.isolated).toContain('D');
    expect(result.componentCount).toBe(2);
  });
});

describe('exportNavGraph', () => {
  test('produces valid nav graph JSON structure', () => {
    const zones = [makeZone('A', 'spawn'), makeZone('B', 'combat')];
    const routes = [makeRoute('r1', 'A', 'B')];
    const navGraph = exportNavGraph(zones, routes);

    expect(navGraph.nodes).toHaveLength(2);
    expect(navGraph.edges).toHaveLength(1);
    expect(navGraph.edges[0].source).toBe('A');
    expect(navGraph.edges[0].target).toBe('B');
    expect(navGraph.metadata.deadEnds).toContain('B');
    expect(navGraph.metadata.entryPoints).toContain('A');
  });
});
