import type { Zone, POI, Route } from '@forgeflow/schemas';
import type { ClipboardSlice, SliceCreator } from '../types';

// ---------------------------------------------------------------------------
// Pure helpers (exported for testing)
// ---------------------------------------------------------------------------

/**
 * Given a set of entity IDs, collect the zone/POI/route objects from state,
 * plus any POIs inside selected zones (implicit selection).
 */
export function collectEntities(
  selectedIds: string[],
  zones: Record<string, Zone>,
  pois: Record<string, POI>,
  routes: Record<string, Route>,
): { zones: Zone[]; pois: POI[]; routes: Route[] } {
  const zoneSet = new Set<string>();
  const poiSet = new Set<string>();
  const routeSet = new Set<string>();

  for (const id of selectedIds) {
    if (zones[id]) zoneSet.add(id);
    else if (pois[id]) poiSet.add(id);
    else if (routes[id]) routeSet.add(id);
  }

  // Also collect POIs inside selected zones (implicit)
  for (const poi of Object.values(pois)) {
    if (poi.zoneId && zoneSet.has(poi.zoneId)) {
      poiSet.add(poi.id);
    }
  }

  // Also collect routes between selected zones
  for (const route of Object.values(routes)) {
    if (
      route.sourceZoneId && zoneSet.has(route.sourceZoneId) &&
      route.targetZoneId && zoneSet.has(route.targetZoneId)
    ) {
      routeSet.add(route.id);
    }
  }

  return {
    zones: [...zoneSet].map((id) => zones[id]).filter(Boolean),
    pois: [...poiSet].map((id) => pois[id]).filter(Boolean),
    routes: [...routeSet].map((id) => routes[id]).filter(Boolean),
  };
}

/**
 * Clone entities with new IDs and an offset, remapping all internal references.
 * Returns the new entities and a map from old IDs to new IDs.
 */
export function cloneEntities(
  srcZones: Zone[],
  srcPOIs: POI[],
  srcRoutes: Route[],
  offset: { x: number; y: number },
): {
  zones: Zone[];
  pois: POI[];
  routes: Route[];
  idMap: Record<string, string>;
} {
  const idMap: Record<string, string> = {};
  const now = new Date().toISOString();

  // Generate new IDs for all entities
  for (const z of srcZones) {
    idMap[z.id] = crypto.randomUUID();
  }
  for (const p of srcPOIs) {
    idMap[p.id] = crypto.randomUUID();
  }
  for (const r of srcRoutes) {
    idMap[r.id] = crypto.randomUUID();
  }

  const zones: Zone[] = srcZones.map((z) => ({
    ...z,
    id: idMap[z.id],
    position: { x: z.position.x + offset.x, y: z.position.y + offset.y },
    ...(z.vertices && {
      vertices: z.vertices.map((v) => ({ ...v })),
    }),
    dimensions: { ...z.dimensions },
    metadata: { ...z.metadata },
    createdAt: now,
    updatedAt: now,
  }));

  const pois: POI[] = srcPOIs.map((p) => ({
    ...p,
    id: idMap[p.id],
    position: { x: p.position.x + offset.x, y: p.position.y + offset.y },
    zoneId: p.zoneId && idMap[p.zoneId] ? idMap[p.zoneId] : p.zoneId,
    properties: { ...p.properties },
    createdAt: now,
    updatedAt: now,
  }));

  const routes: Route[] = srcRoutes.map((r) => ({
    ...r,
    id: idMap[r.id],
    points: r.points.map((pt) => ({
      position: { x: pt.position.x + offset.x, y: pt.position.y + offset.y },
      ...(pt.controlPoint1 && {
        controlPoint1: { x: pt.controlPoint1.x + offset.x, y: pt.controlPoint1.y + offset.y },
      }),
      ...(pt.controlPoint2 && {
        controlPoint2: { x: pt.controlPoint2.x + offset.x, y: pt.controlPoint2.y + offset.y },
      }),
    })),
    sourceZoneId: r.sourceZoneId && idMap[r.sourceZoneId] ? idMap[r.sourceZoneId] : r.sourceZoneId,
    targetZoneId: r.targetZoneId && idMap[r.targetZoneId] ? idMap[r.targetZoneId] : r.targetZoneId,
    sourceRouteId: r.sourceRouteId && idMap[r.sourceRouteId] ? idMap[r.sourceRouteId] : r.sourceRouteId,
    targetRouteId: r.targetRouteId && idMap[r.targetRouteId] ? idMap[r.targetRouteId] : r.targetRouteId,
    sourceAnchor: r.sourceAnchor ? { ...r.sourceAnchor } : null,
    targetAnchor: r.targetAnchor ? { ...r.targetAnchor } : null,
    createdAt: now,
    updatedAt: now,
  }));

  return { zones, pois, routes, idMap };
}

// ---------------------------------------------------------------------------
// Slice
// ---------------------------------------------------------------------------

const PASTE_OFFSET = 40;

export const createClipboardSlice: SliceCreator<ClipboardSlice> = (
  set,
  get,
) => ({
  clipboard: null,

  copySelection: () => {
    const { selectedIds, zones, pois, routes } = get();
    if (selectedIds.length === 0) return;

    const collected = collectEntities(selectedIds, zones, pois, routes);
    if (collected.zones.length === 0 && collected.pois.length === 0 && collected.routes.length === 0) return;

    set({ clipboard: collected });
  },

  paste: (cursorWorld?: { x: number; y: number }) => {
    const state = get();
    const { clipboard } = state;
    if (!clipboard) return;
    if (clipboard.zones.length === 0 && clipboard.pois.length === 0 && clipboard.routes.length === 0) return;

    // Compute offset: center of clipboard content → cursor, or fixed offset
    let offset = { x: PASTE_OFFSET, y: PASTE_OFFSET };
    if (cursorWorld) {
      // Find bounding center of clipboard entities
      const allPositions = [
        ...clipboard.zones.map((z) => z.position),
        ...clipboard.pois.map((p) => p.position),
      ];
      if (allPositions.length > 0) {
        const cx = allPositions.reduce((s, p) => s + p.x, 0) / allPositions.length;
        const cy = allPositions.reduce((s, p) => s + p.y, 0) / allPositions.length;
        offset = { x: cursorWorld.x - cx, y: cursorWorld.y - cy };
      }
    }

    state.pushSnapshot();

    const { zones: newZones, pois: newPOIs, routes: newRoutes } = cloneEntities(
      clipboard.zones,
      clipboard.pois,
      clipboard.routes,
      offset,
    );

    // Insert cloned entities into store
    set((s) => {
      const updatedZones = { ...s.zones };
      for (const z of newZones) updatedZones[z.id] = z;

      const updatedPOIs = { ...s.pois };
      for (const p of newPOIs) updatedPOIs[p.id] = p;

      const updatedRoutes = { ...s.routes };
      for (const r of newRoutes) updatedRoutes[r.id] = r;

      // Select the pasted entities
      const newSelectedIds = [
        ...newZones.map((z) => z.id),
        ...newPOIs.map((p) => p.id),
        ...newRoutes.map((r) => r.id),
      ];

      return {
        zones: updatedZones,
        pois: updatedPOIs,
        routes: updatedRoutes,
        selectedIds: newSelectedIds,
        selectionType: newZones.length > 0 ? 'zone' : newPOIs.length > 0 ? 'poi' : 'route',
      };
    });
  },

  duplicateSelection: () => {
    const state = get();
    const { selectedIds, zones, pois, routes } = state;
    if (selectedIds.length === 0) return;

    const collected = collectEntities(selectedIds, zones, pois, routes);
    if (collected.zones.length === 0 && collected.pois.length === 0 && collected.routes.length === 0) return;

    state.pushSnapshot();

    const offset = { x: PASTE_OFFSET, y: PASTE_OFFSET };
    const { zones: newZones, pois: newPOIs, routes: newRoutes } = cloneEntities(
      collected.zones,
      collected.pois,
      collected.routes,
      offset,
    );

    set((s) => {
      const updatedZones = { ...s.zones };
      for (const z of newZones) updatedZones[z.id] = z;

      const updatedPOIs = { ...s.pois };
      for (const p of newPOIs) updatedPOIs[p.id] = p;

      const updatedRoutes = { ...s.routes };
      for (const r of newRoutes) updatedRoutes[r.id] = r;

      const newSelectedIds = [
        ...newZones.map((z) => z.id),
        ...newPOIs.map((p) => p.id),
        ...newRoutes.map((r) => r.id),
      ];

      return {
        zones: updatedZones,
        pois: updatedPOIs,
        routes: updatedRoutes,
        selectedIds: newSelectedIds,
        selectionType: newZones.length > 0 ? 'zone' : newPOIs.length > 0 ? 'poi' : 'route',
      };
    });
  },
});
