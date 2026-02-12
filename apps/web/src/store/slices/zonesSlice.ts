import type { Zone, ZoneCreate, ZoneUpdate, ZoneType } from '@forgeflow/schemas';
import type { ZonesSlice, SliceCreator } from '../types';

export const createZonesSlice: SliceCreator<ZonesSlice> = (set, get) => ({
  // ---- State ----
  zones: {},

  // ---- Actions ----

  addZone: (data: ZoneCreate): Zone => {
    const now = new Date().toISOString();
    const zone: Zone = {
      id: crypto.randomUUID(),
      type: data.type,
      shape: data.shape ?? 'rectangle',
      label: data.label,
      position: { ...data.position },
      dimensions: { ...data.dimensions },
      rotation: data.rotation ?? 0,
      ...(data.radius !== undefined && { radius: data.radius }),
      ...(data.vertices !== undefined && { vertices: data.vertices.map((v) => ({ ...v })) }),
      biomeId: null,
      metadata: data.metadata ? { ...data.metadata } : {},
      createdAt: now,
      updatedAt: now,
    };

    set((state) => ({
      zones: { ...state.zones, [zone.id]: zone },
    }));

    return zone;
  },

  updateZone: (id: string, data: ZoneUpdate) =>
    set((state) => {
      const existing = state.zones[id];
      if (!existing) return state;

      const updated: Zone = {
        ...existing,
        ...(data.type !== undefined && { type: data.type }),
        ...(data.shape !== undefined && { shape: data.shape }),
        ...(data.label !== undefined && { label: data.label }),
        ...(data.position !== undefined && { position: { ...data.position } }),
        ...(data.dimensions !== undefined && {
          dimensions: { ...data.dimensions },
        }),
        ...(data.rotation !== undefined && { rotation: data.rotation }),
        ...(data.radius !== undefined && { radius: data.radius }),
        ...(data.vertices !== undefined && {
          vertices: data.vertices.map((v) => ({ ...v })),
        }),
        ...(data.biomeId !== undefined && { biomeId: data.biomeId }),
        ...(data.metadata !== undefined && {
          metadata: { ...data.metadata },
        }),
        ...(data.zIndex !== undefined && { zIndex: data.zIndex }),
        updatedAt: new Date().toISOString(),
      };

      return { zones: { ...state.zones, [id]: updated } };
    }),

  removeZone: (id: string) =>
    set((state) => {
      const { [id]: _removed, ...remainingZones } = state.zones;

      // --- Cascade: delete POIs assigned to this zone ---
      const remainingPOIs: Record<string, typeof state.pois[string]> = {};
      for (const [poiId, poi] of Object.entries(state.pois)) {
        if (poi.zoneId !== id) {
          remainingPOIs[poiId] = poi;
        }
      }

      // --- Cascade: delete routes connected to this zone ---
      const deletedRouteIds = new Set<string>();
      const remainingRoutes: Record<string, typeof state.routes[string]> = {};
      for (const [routeId, route] of Object.entries(state.routes)) {
        if (route.sourceZoneId === id || route.targetZoneId === id) {
          deletedRouteIds.add(routeId);
        } else {
          remainingRoutes[routeId] = route;
        }
      }

      // --- Cascade: clear route-to-route links referencing deleted routes ---
      if (deletedRouteIds.size > 0) {
        const now = new Date().toISOString();
        for (const [routeId, route] of Object.entries(remainingRoutes)) {
          const srcHit = route.sourceRouteId && deletedRouteIds.has(route.sourceRouteId);
          const tgtHit = route.targetRouteId && deletedRouteIds.has(route.targetRouteId);
          if (srcHit || tgtHit) {
            remainingRoutes[routeId] = {
              ...route,
              ...(srcHit && { sourceRouteId: null }),
              ...(tgtHit && { targetRouteId: null }),
              updatedAt: now,
            };
          }
        }
      }

      // --- Cascade: clear selection if it references the deleted zone ---
      const selectedIds = state.selectedIds.filter((sid) => sid !== id);

      return {
        zones: remainingZones,
        pois: remainingPOIs,
        routes: remainingRoutes,
        selectedIds,
        selectionType: selectedIds.length === 0 ? null : state.selectionType,
      };
    }),

  getZone: (id: string): Zone | undefined => {
    return get().zones[id];
  },

  getZonesByType: (type: ZoneType): Zone[] => {
    return Object.values(get().zones).filter((z) => z.type === type);
  },
});
