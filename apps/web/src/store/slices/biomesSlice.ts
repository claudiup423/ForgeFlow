import type {
  BiomeConfig,
  BiomeConfigCreate,
  BiomeConfigUpdate,
  BiomeType,
  GameplayModifiers,
} from '@forgeflow/schemas';
import { GROUND_MATERIALS } from '@forgeflow/schemas';
import type { BiomesSlice, SliceCreator } from '../types';

/** Sensible defaults matching each biome's thematic profile. */
const DEFAULT_GAMEPLAY_MODIFIERS: GameplayModifiers = {
  enabled: true,
  movementSpeedMultiplier: 1.0,
  visibilityRange: 100,
  damageMultiplier: 1.0,
};

/** Map biome type to a default lighting profile. */
const DEFAULT_LIGHTING: Record<BiomeType, BiomeConfig['lightingProfile']> = {
  forest: 'sunlit_canopy',
  lava: 'volcanic_glow',
  water: 'underwater_ambient',
  ruins: 'moonlit_ruins',
  cave: 'cave_darkness',
  swamp: 'foggy_marsh',
};

/** Map biome type to a default ambient sound. */
const DEFAULT_AMBIENT: Record<BiomeType, BiomeConfig['ambientSound']> = {
  forest: 'forest_birds_wind',
  lava: 'lava_rumble',
  water: 'water_flow',
  ruins: 'wind_whistle',
  cave: 'cave_drip',
  swamp: 'swamp_crickets',
};

export const createBiomesSlice: SliceCreator<BiomesSlice> = (set, get) => ({
  // ---- State ----
  biomes: {},

  // ---- Actions ----

  addBiome: (data: BiomeConfigCreate): BiomeConfig => {
    const now = new Date().toISOString();
    const biome: BiomeConfig = {
      id: crypto.randomUUID(),
      type: data.type,
      groundMaterial: data.groundMaterial ?? GROUND_MATERIALS[data.type],
      foliageDensity: data.foliageDensity ?? 50,
      lightingProfile: data.lightingProfile ?? DEFAULT_LIGHTING[data.type],
      ambientSound: data.ambientSound ?? DEFAULT_AMBIENT[data.type],
      gameplayModifiers: {
        ...DEFAULT_GAMEPLAY_MODIFIERS,
        ...(data.gameplayModifiers ?? {}),
      },
      createdAt: now,
      updatedAt: now,
    };

    set((state) => ({
      biomes: { ...state.biomes, [biome.id]: biome },
    }));

    return biome;
  },

  updateBiome: (id: string, data: BiomeConfigUpdate) =>
    set((state) => {
      const existing = state.biomes[id];
      if (!existing) return state;

      const updated: BiomeConfig = {
        ...existing,
        ...(data.groundMaterial !== undefined && {
          groundMaterial: data.groundMaterial,
        }),
        ...(data.foliageDensity !== undefined && {
          foliageDensity: data.foliageDensity,
        }),
        ...(data.lightingProfile !== undefined && {
          lightingProfile: data.lightingProfile,
        }),
        ...(data.ambientSound !== undefined && {
          ambientSound: data.ambientSound,
        }),
        ...(data.gameplayModifiers !== undefined && {
          gameplayModifiers: {
            ...existing.gameplayModifiers,
            ...data.gameplayModifiers,
          },
        }),
        updatedAt: new Date().toISOString(),
      };

      return { biomes: { ...state.biomes, [id]: updated } };
    }),

  removeBiome: (id: string) =>
    set((state) => {
      const { [id]: _removed, ...rest } = state.biomes;

      // Also unassign this biome from any zones that reference it.
      const updatedZones = { ...state.zones };
      let zonesChanged = false;
      for (const zoneId of Object.keys(updatedZones)) {
        if (updatedZones[zoneId].biomeId === id) {
          updatedZones[zoneId] = {
            ...updatedZones[zoneId],
            biomeId: null,
            updatedAt: new Date().toISOString(),
          };
          zonesChanged = true;
        }
      }

      return {
        biomes: rest,
        ...(zonesChanged ? { zones: updatedZones } : {}),
      };
    }),

  getBiome: (id: string): BiomeConfig | undefined => {
    return get().biomes[id];
  },

  getBiomesByType: (type: BiomeType): BiomeConfig[] => {
    return Object.values(get().biomes).filter((b) => b.type === type);
  },

  assignBiomeToZone: (biomeId: string, zoneId: string) =>
    set((state) => {
      const zone = state.zones[zoneId];
      const biome = state.biomes[biomeId];
      if (!zone || !biome) return state;

      return {
        zones: {
          ...state.zones,
          [zoneId]: {
            ...zone,
            biomeId,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }),

  unassignBiomeFromZone: (zoneId: string) =>
    set((state) => {
      const zone = state.zones[zoneId];
      if (!zone) return state;

      return {
        zones: {
          ...state.zones,
          [zoneId]: {
            ...zone,
            biomeId: null,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }),
});
