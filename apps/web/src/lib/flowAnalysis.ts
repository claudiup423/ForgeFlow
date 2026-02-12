/**
 * Flow analysis — graph algorithms for level route analysis.
 * Pure functions, no store dependency.
 */

import type { Zone, Route } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FlowNode {
  id: string;
  label: string;
  type: string;
  inDegree: number;
  outDegree: number;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

export interface FlowAnalysisResult {
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** Zone IDs with no incoming routes */
  noIncoming: string[];
  /** Zone IDs with no outgoing routes */
  noOutgoing: string[];
  /** Zone IDs not reachable from any spawn zone */
  isolated: string[];
  /** Sets of zone IDs forming cycles */
  loops: string[][];
  /** Number of connected components */
  componentCount: number;
}

export interface NavGraphExport {
  nodes: { id: string; label: string; type: string }[];
  edges: { source: string; target: string; label: string; routeId: string }[];
  metadata: {
    deadEnds: string[];
    entryPoints: string[];
    isolated: string[];
    loops: string[][];
  };
}

// ---------------------------------------------------------------------------
// Build adjacency
// ---------------------------------------------------------------------------

export function buildAdjacency(
  zones: Zone[],
  routes: Route[],
): { adj: Record<string, Set<string>>; reverseAdj: Record<string, Set<string>>; edgeMap: FlowEdge[] } {
  const adj: Record<string, Set<string>> = {};
  const reverseAdj: Record<string, Set<string>> = {};
  const edgeMap: FlowEdge[] = [];

  for (const zone of zones) {
    adj[zone.id] = new Set();
    reverseAdj[zone.id] = new Set();
  }

  for (const route of routes) {
    if (route.sourceZoneId && route.targetZoneId) {
      adj[route.sourceZoneId]?.add(route.targetZoneId);
      reverseAdj[route.targetZoneId]?.add(route.sourceZoneId);
      edgeMap.push({
        id: route.id,
        source: route.sourceZoneId,
        target: route.targetZoneId,
        label: route.label,
      });
    }
  }

  return { adj, reverseAdj, edgeMap };
}

// ---------------------------------------------------------------------------
// BFS reachability
// ---------------------------------------------------------------------------

export function bfsReachable(
  startIds: string[],
  adj: Record<string, Set<string>>,
): Set<string> {
  const visited = new Set<string>();
  const queue = [...startIds];
  for (const id of queue) visited.add(id);

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const neighbor of adj[current] ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return visited;
}

// ---------------------------------------------------------------------------
// Cycle detection (DFS-based)
// ---------------------------------------------------------------------------

export function detectCycles(
  zoneIds: string[],
  adj: Record<string, Set<string>>,
): string[][] {
  const cycles: string[][] = [];
  const visited = new Set<string>();
  const inStack = new Set<string>();
  const path: string[] = [];

  function dfs(node: string) {
    if (inStack.has(node)) {
      // Found cycle — extract it from path
      const cycleStart = path.indexOf(node);
      if (cycleStart >= 0) {
        cycles.push(path.slice(cycleStart));
      }
      return;
    }
    if (visited.has(node)) return;

    visited.add(node);
    inStack.add(node);
    path.push(node);

    for (const neighbor of adj[node] ?? []) {
      dfs(neighbor);
    }

    path.pop();
    inStack.delete(node);
  }

  for (const id of zoneIds) {
    if (!visited.has(id)) {
      dfs(id);
    }
  }

  return cycles;
}

// ---------------------------------------------------------------------------
// Connected components (undirected)
// ---------------------------------------------------------------------------

export function countComponents(
  zoneIds: string[],
  adj: Record<string, Set<string>>,
  reverseAdj: Record<string, Set<string>>,
): number {
  const visited = new Set<string>();
  let count = 0;

  for (const id of zoneIds) {
    if (visited.has(id)) continue;
    count++;
    // BFS undirected
    const queue = [id];
    visited.add(id);
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const neighbor of adj[current] ?? []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
      for (const neighbor of reverseAdj[current] ?? []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
  }

  return count;
}

// ---------------------------------------------------------------------------
// Full analysis
// ---------------------------------------------------------------------------

export function analyzeFlow(
  zones: Zone[],
  routes: Route[],
): FlowAnalysisResult {
  const zoneIds = zones.map((z) => z.id);
  const { adj, reverseAdj, edgeMap } = buildAdjacency(zones, routes);

  // Build nodes
  const nodes: FlowNode[] = zones.map((z) => ({
    id: z.id,
    label: z.label,
    type: z.type,
    inDegree: reverseAdj[z.id]?.size ?? 0,
    outDegree: adj[z.id]?.size ?? 0,
  }));

  // Dead-end detection
  const noIncoming = zoneIds.filter((id) => (reverseAdj[id]?.size ?? 0) === 0);
  const noOutgoing = zoneIds.filter((id) => (adj[id]?.size ?? 0) === 0);

  // Isolated: not reachable from any spawn zone
  const spawnZones = zones.filter((z) => z.type === 'spawn').map((z) => z.id);
  const startNodes = spawnZones.length > 0 ? spawnZones : zoneIds.slice(0, 1);
  const reachable = bfsReachable(startNodes, adj);
  // Also check reachability through reverse edges (bidirectional BFS)
  const biReachable = bfsReachable(startNodes, (() => {
    const biAdj: Record<string, Set<string>> = {};
    for (const id of zoneIds) {
      biAdj[id] = new Set([...(adj[id] ?? []), ...(reverseAdj[id] ?? [])]);
    }
    return biAdj;
  })());
  const isolated = zoneIds.filter((id) => !biReachable.has(id));

  // Cycles
  const loops = detectCycles(zoneIds, adj);

  // Components
  const componentCount = countComponents(zoneIds, adj, reverseAdj);

  return {
    nodes,
    edges: edgeMap,
    noIncoming,
    noOutgoing,
    isolated,
    loops,
    componentCount,
  };
}

// ---------------------------------------------------------------------------
// Export nav graph
// ---------------------------------------------------------------------------

export function exportNavGraph(
  zones: Zone[],
  routes: Route[],
): NavGraphExport {
  const analysis = analyzeFlow(zones, routes);

  return {
    nodes: analysis.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      type: n.type,
    })),
    edges: analysis.edges.map((e) => ({
      source: e.source,
      target: e.target,
      label: e.label,
      routeId: e.id,
    })),
    metadata: {
      deadEnds: analysis.noOutgoing,
      entryPoints: analysis.noIncoming,
      isolated: analysis.isolated,
      loops: analysis.loops,
    },
  };
}
