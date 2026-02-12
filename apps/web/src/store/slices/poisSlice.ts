import type { POI, POICreate, POIUpdate } from '@forgeflow/schemas';
import type { POIsSlice, SliceCreator } from '../types';

export const createPOIsSlice: SliceCreator<POIsSlice> = (set, get) => ({
  // ---- State ----
  pois: {},

  // ---- Actions ----

  addPOI: (data: POICreate): POI => {
    const now = new Date().toISOString();
    const poi: POI = {
      id: crypto.randomUUID(),
      type: data.type,
      label: data.label,
      position: { ...data.position },
      zoneId: data.zoneId ?? null,
      properties: data.properties ? { ...data.properties } : {},
      createdAt: now,
      updatedAt: now,
    };

    set((state) => ({
      pois: { ...state.pois, [poi.id]: poi },
    }));

    return poi;
  },

  updatePOI: (id: string, data: POIUpdate) =>
    set((state) => {
      const existing = state.pois[id];
      if (!existing) return state;

      const updated: POI = {
        ...existing,
        ...(data.type !== undefined && { type: data.type }),
        ...(data.label !== undefined && { label: data.label }),
        ...(data.position !== undefined && { position: { ...data.position } }),
        ...(data.zoneId !== undefined && { zoneId: data.zoneId }),
        ...(data.properties !== undefined && {
          properties: { ...data.properties },
        }),
        ...(data.zIndex !== undefined && { zIndex: data.zIndex }),
        updatedAt: new Date().toISOString(),
      };

      return { pois: { ...state.pois, [id]: updated } };
    }),

  removePOI: (id: string) =>
    set((state) => {
      const { [id]: _removed, ...rest } = state.pois;
      return { pois: rest };
    }),

  getPOI: (id: string): POI | undefined => {
    return get().pois[id];
  },

  getPOIsByZone: (zoneId: string): POI[] => {
    return Object.values(get().pois).filter((p) => p.zoneId === zoneId);
  },
});
