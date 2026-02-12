import type { Route, RouteCreate, RouteUpdate } from '@forgeflow/schemas';
import type { RoutesSlice, SliceCreator } from '../types';

export const createRoutesSlice: SliceCreator<RoutesSlice> = (set, get) => ({
  // ---- State ----
  routes: {},

  // ---- Actions ----

  addRoute: (data: RouteCreate): Route => {
    const now = new Date().toISOString();
    const route: Route = {
      id: crypto.randomUUID(),
      label: data.label,
      points: data.points.map((p) => ({
        position: { ...p.position },
        ...(p.controlPoint1 && { controlPoint1: { ...p.controlPoint1 } }),
        ...(p.controlPoint2 && { controlPoint2: { ...p.controlPoint2 } }),
      })),
      sourceZoneId: data.sourceZoneId ?? null,
      targetZoneId: data.targetZoneId ?? null,
      sourceRouteId: data.sourceRouteId ?? null,
      targetRouteId: data.targetRouteId ?? null,
      sourceAnchor: data.sourceAnchor ?? null,
      targetAnchor: data.targetAnchor ?? null,
      color: data.color ?? '#FFFFFF',
      animated: data.animated ?? false,
      ...(data.width !== undefined && { width: data.width }),
      ...(data.terrainType !== undefined && { terrainType: data.terrainType }),
      ...(data.terrainCost !== undefined && { terrainCost: data.terrainCost }),
      ...(data.movementSpeedMultiplier !== undefined && { movementSpeedMultiplier: data.movementSpeedMultiplier }),
      createdAt: now,
      updatedAt: now,
    };

    set((state) => ({
      routes: { ...state.routes, [route.id]: route },
    }));

    return route;
  },

  updateRoute: (id: string, data: RouteUpdate) =>
    set((state) => {
      const existing = state.routes[id];
      if (!existing) return state;

      const updated: Route = {
        ...existing,
        ...(data.label !== undefined && { label: data.label }),
        ...(data.points !== undefined && {
          points: data.points.map((p) => ({
            position: { ...p.position },
            ...(p.controlPoint1 && { controlPoint1: { ...p.controlPoint1 } }),
            ...(p.controlPoint2 && { controlPoint2: { ...p.controlPoint2 } }),
          })),
        }),
        ...(data.sourceZoneId !== undefined && {
          sourceZoneId: data.sourceZoneId,
        }),
        ...(data.targetZoneId !== undefined && {
          targetZoneId: data.targetZoneId,
        }),
        ...(data.sourceRouteId !== undefined && {
          sourceRouteId: data.sourceRouteId,
        }),
        ...(data.targetRouteId !== undefined && {
          targetRouteId: data.targetRouteId,
        }),
        ...(data.sourceAnchor !== undefined && {
          sourceAnchor: data.sourceAnchor,
        }),
        ...(data.targetAnchor !== undefined && {
          targetAnchor: data.targetAnchor,
        }),
        ...(data.color !== undefined && { color: data.color }),
        ...(data.animated !== undefined && { animated: data.animated }),
        ...(data.width !== undefined && { width: data.width }),
        ...(data.terrainType !== undefined && {
          terrainType: data.terrainType === null ? undefined : data.terrainType,
        }),
        ...(data.terrainCost !== undefined && { terrainCost: data.terrainCost }),
        ...(data.movementSpeedMultiplier !== undefined && { movementSpeedMultiplier: data.movementSpeedMultiplier }),
        ...(data.zIndex !== undefined && { zIndex: data.zIndex }),
        updatedAt: new Date().toISOString(),
      };

      return { routes: { ...state.routes, [id]: updated } };
    }),

  removeRoute: (id: string) =>
    set((state) => {
      const { [id]: _removed, ...rest } = state.routes;
      const cleaned: Record<string, Route> = {};
      for (const [rid, route] of Object.entries(rest)) {
        if (route.sourceRouteId === id || route.targetRouteId === id) {
          cleaned[rid] = {
            ...route,
            ...(route.sourceRouteId === id && { sourceRouteId: null }),
            ...(route.targetRouteId === id && { targetRouteId: null }),
            updatedAt: new Date().toISOString(),
          };
        } else {
          cleaned[rid] = route;
        }
      }
      return { routes: cleaned };
    }),

  getRoute: (id: string): Route | undefined => {
    return get().routes[id];
  },

  getRoutesByZone: (zoneId: string): Route[] => {
    return Object.values(get().routes).filter(
      (r) => r.sourceZoneId === zoneId || r.targetZoneId === zoneId,
    );
  },

  getRoutesByRoute: (routeId: string): Route[] => {
    return Object.values(get().routes).filter(
      (r) => r.sourceRouteId === routeId || r.targetRouteId === routeId,
    );
  },
});
