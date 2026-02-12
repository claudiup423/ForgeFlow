import { UUID } from './common';

export const BIOME_TYPES = ['forest', 'lava', 'water', 'ruins', 'cave', 'swamp'] as const;
export type BiomeType = typeof BIOME_TYPES[number];

export const BIOME_COLORS: Record<BiomeType, string> = {
  forest: '#22C55E',
  lava: '#EF4444',
  water: '#3B82F6',
  ruins: '#6B7280',
  cave: '#78716C',
  swamp: '#84CC16',
};

export const LIGHTING_PROFILES = ['sunlit_canopy', 'volcanic_glow', 'underwater_ambient', 'moonlit_ruins', 'cave_darkness', 'foggy_marsh'] as const;
export type LightingProfile = typeof LIGHTING_PROFILES[number];

export const AMBIENT_SOUNDS = ['forest_birds_wind', 'lava_rumble', 'water_flow', 'wind_whistle', 'cave_drip', 'swamp_crickets'] as const;
export type AmbientSound = typeof AMBIENT_SOUNDS[number];

export interface BiomeConfig {
  id: UUID;
  type: BiomeType;
  groundMaterial: string;
  foliageDensity: number; // 0-100
  lightingProfile: LightingProfile;
  ambientSound: AmbientSound;
  gameplayModifiers: GameplayModifiers;
  createdAt: string;
  updatedAt: string;
}

export interface GameplayModifiers {
  enabled: boolean;
  movementSpeedMultiplier: number;
  visibilityRange: number;
  damageMultiplier: number;
}

export interface BiomeConfigCreate {
  type: BiomeType;
  groundMaterial?: string;
  foliageDensity?: number;
  lightingProfile?: LightingProfile;
  ambientSound?: AmbientSound;
  gameplayModifiers?: Partial<GameplayModifiers>;
}

export interface BiomeConfigUpdate {
  groundMaterial?: string;
  foliageDensity?: number;
  lightingProfile?: LightingProfile;
  ambientSound?: AmbientSound;
  gameplayModifiers?: Partial<GameplayModifiers>;
}

export const GROUND_MATERIALS: Record<BiomeType, string> = {
  forest: 'Forest Floor',
  lava: 'Volcanic Rock',
  water: 'Sand',
  ruins: 'Stone Brick',
  cave: 'Cave Stone',
  swamp: 'Mud',
};
