/**
 * Design metrics — pure computation functions for level analysis.
 * All functions take plain data, no store dependency.
 */

import type { Zone, POI, Route } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ZoneCountByType {
  type: string;
  count: number;
}

export interface AreaCoverageByType {
  type: string;
  area: number;
  percentage: number;
}

export interface EnemyDensityByZone {
  zoneId: string;
  label: string;
  enemyCount: number;
  area: number;
  density: number; // enemies per 10,000 sq units
}

export interface LevelMetrics {
  zoneCount: number;
  zoneCountByType: ZoneCountByType[];
  totalArea: number;
  areaCoverageByType: AreaCoverageByType[];
  poiCount: number;
  poiDensity: number; // POIs per 10,000 sq units
  enemyDensityByZone: EnemyDensityByZone[];
  routeCount: number;
  connectivityScore: number; // 0-100
  levelBounds: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
}

// ---------------------------------------------------------------------------
// Computation
// ---------------------------------------------------------------------------

export function computeZoneArea(zone: Zone): number {
  const shape = zone.shape ?? 'rectangle';
  if (shape === 'circle') {
    const r = zone.radius ?? zone.dimensions.width / 2;
    return Math.PI * r * r;
  }
  // rectangle and polygon use bounding box area
  return zone.dimensions.width * zone.dimensions.height;
}

export function computeZoneCountByType(zones: Zone[]): ZoneCountByType[] {
  const counts: Record<string, number> = {};
  for (const zone of zones) {
    counts[zone.type] = (counts[zone.type] ?? 0) + 1;
  }
  return Object.entries(counts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);
}

export function computeAreaCoverageByType(zones: Zone[]): AreaCoverageByType[] {
  const areas: Record<string, number> = {};
  let totalArea = 0;
  for (const zone of zones) {
    const area = computeZoneArea(zone);
    areas[zone.type] = (areas[zone.type] ?? 0) + area;
    totalArea += area;
  }
  return Object.entries(areas)
    .map(([type, area]) => ({
      type,
      area: Math.round(area),
      percentage: totalArea > 0 ? Math.round((area / totalArea) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.area - a.area);
}

export function computeEnemyDensityByZone(
  zones: Zone[],
  pois: POI[],
): EnemyDensityByZone[] {
  const enemyCounts: Record<string, number> = {};
  for (const poi of pois) {
    if (poi.type === 'enemy_spawn' && poi.zoneId) {
      enemyCounts[poi.zoneId] = (enemyCounts[poi.zoneId] ?? 0) + 1;
    }
  }

  return zones
    .filter((z) => enemyCounts[z.id] !== undefined)
    .map((zone) => {
      const area = computeZoneArea(zone);
      const enemyCount = enemyCounts[zone.id] ?? 0;
      return {
        zoneId: zone.id,
        label: zone.label,
        enemyCount,
        area: Math.round(area),
        density: area > 0 ? Math.round((enemyCount / area) * 100000) / 10 : 0,
      };
    })
    .sort((a, b) => b.density - a.density);
}

export function computeConnectivityScore(
  zones: Zone[],
  routes: Route[],
): number {
  if (zones.length <= 1) return 100;

  // Build adjacency set
  const connected = new Set<string>();
  for (const route of routes) {
    if (route.sourceZoneId) connected.add(route.sourceZoneId);
    if (route.targetZoneId) connected.add(route.targetZoneId);
  }

  // BFS from first zone
  const zoneIds = zones.map((z) => z.id);
  const adj: Record<string, Set<string>> = {};
  for (const id of zoneIds) adj[id] = new Set();
  for (const route of routes) {
    if (route.sourceZoneId && route.targetZoneId) {
      adj[route.sourceZoneId]?.add(route.targetZoneId);
      adj[route.targetZoneId]?.add(route.sourceZoneId);
    }
  }

  const visited = new Set<string>();
  const queue = [zoneIds[0]];
  visited.add(zoneIds[0]);
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const neighbor of adj[current] ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return Math.round((visited.size / zoneIds.length) * 100);
}

export function computeLevelBounds(zones: Zone[]): LevelMetrics['levelBounds'] {
  if (zones.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const zone of zones) {
    const shape = zone.shape ?? 'rectangle';
    if (shape === 'circle') {
      const r = zone.radius ?? zone.dimensions.width / 2;
      minX = Math.min(minX, zone.position.x - r);
      minY = Math.min(minY, zone.position.y - r);
      maxX = Math.max(maxX, zone.position.x + r);
      maxY = Math.max(maxY, zone.position.y + r);
    } else {
      minX = Math.min(minX, zone.position.x);
      minY = Math.min(minY, zone.position.y);
      maxX = Math.max(maxX, zone.position.x + zone.dimensions.width);
      maxY = Math.max(maxY, zone.position.y + zone.dimensions.height);
    }
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function computeLevelMetrics(
  zones: Record<string, Zone>,
  pois: Record<string, POI>,
  routes: Record<string, Route>,
): LevelMetrics {
  const zoneList = Object.values(zones);
  const poiList = Object.values(pois);
  const routeList = Object.values(routes);

  const totalArea = zoneList.reduce((sum, z) => sum + computeZoneArea(z), 0);
  const levelBounds = computeLevelBounds(zoneList);

  return {
    zoneCount: zoneList.length,
    zoneCountByType: computeZoneCountByType(zoneList),
    totalArea: Math.round(totalArea),
    areaCoverageByType: computeAreaCoverageByType(zoneList),
    poiCount: poiList.length,
    poiDensity: totalArea > 0 ? Math.round((poiList.length / totalArea) * 100000) / 10 : 0,
    enemyDensityByZone: computeEnemyDensityByZone(zoneList, poiList),
    routeCount: routeList.length,
    connectivityScore: computeConnectivityScore(zoneList, routeList),
    levelBounds,
  };
}
