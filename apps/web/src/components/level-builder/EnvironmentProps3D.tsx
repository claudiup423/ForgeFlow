'use client';

import { useMemo } from 'react';
import type { Zone, BiomeConfig, BiomeType } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Deterministic seeded random
// ---------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Convert a zone ID string to a numeric seed. */
function idToSeed(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return hash;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface EnvironmentProps3DProps {
  zone: Zone;
  biome: BiomeConfig | undefined;
}

// ---------------------------------------------------------------------------
// Internal types
// ---------------------------------------------------------------------------

interface PropInstance {
  key: string;
  position: [number, number, number];
  scale: number;
  rotation: number;
}

// ---------------------------------------------------------------------------
// Tree (forest / swamp)
// ---------------------------------------------------------------------------

function Tree({ position, scale, rotation }: Omit<PropInstance, 'key'>) {
  return (
    <group position={position} scale={scale} rotation={[0, rotation, 0]}>
      {/* Trunk */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.1, 0.8, 6]} />
        <meshStandardMaterial color="#8B5E3C" roughness={0.9} />
      </mesh>
      {/* Canopy */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <coneGeometry args={[0.35, 0.9, 6]} />
        <meshStandardMaterial color="#228B22" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <coneGeometry args={[0.25, 0.6, 6]} />
        <meshStandardMaterial color="#2E8B2E" roughness={0.8} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Ruin block (ruins)
// ---------------------------------------------------------------------------

function RuinBlock({ position, scale, rotation }: Omit<PropInstance, 'key'>) {
  const h = 0.3 + scale * 0.6;
  const w = 0.2 + scale * 0.3;
  return (
    <mesh position={[position[0], h / 2, position[2]]} rotation={[0, rotation, 0]} castShadow>
      <boxGeometry args={[w, h, w]} />
      <meshStandardMaterial color="#9CA3AF" roughness={0.85} metalness={0.05} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Cave pillar (cave)
// ---------------------------------------------------------------------------

function CavePillar({ position, scale, rotation }: Omit<PropInstance, 'key'>) {
  const h = 0.8 + scale * 1.5;
  return (
    <mesh position={[position[0], h / 2, position[2]]} rotation={[0, rotation, 0]} castShadow>
      <boxGeometry args={[0.25, h, 0.25]} />
      <meshStandardMaterial color="#78716C" roughness={0.9} metalness={0.1} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Lava overlay
// ---------------------------------------------------------------------------

function LavaOverlay({ zone }: { zone: Zone }) {
  return (
    <mesh
      position={[
        zone.position.x + zone.dimensions.width / 2,
        0.02,
        zone.position.y + zone.dimensions.height / 2,
      ]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[zone.dimensions.width, zone.dimensions.height]} />
      <meshStandardMaterial
        color="#EF4444"
        emissive="#FF4500"
        emissiveIntensity={0.5}
        transparent
        opacity={0.35}
        depthWrite={false}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Water overlay
// ---------------------------------------------------------------------------

function WaterOverlay({ zone }: { zone: Zone }) {
  return (
    <mesh
      position={[
        zone.position.x + zone.dimensions.width / 2,
        0.05,
        zone.position.y + zone.dimensions.height / 2,
      ]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[zone.dimensions.width, zone.dimensions.height]} />
      <meshStandardMaterial
        color="#3B82F6"
        transparent
        opacity={0.3}
        depthWrite={false}
        roughness={0.1}
        metalness={0.3}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Generate scatter positions
// ---------------------------------------------------------------------------

function generateProps(zone: Zone, density: number): PropInstance[] {
  const rng = mulberry32(idToSeed(zone.id));
  // density is 0-100, map to a count relative to zone area
  const area = zone.dimensions.width * zone.dimensions.height;
  const count = Math.max(1, Math.round((area * density) / 400));

  const props: PropInstance[] = [];
  const margin = 0.3;

  for (let i = 0; i < count; i++) {
    const lx = margin + rng() * (zone.dimensions.width - margin * 2);
    const lz = margin + rng() * (zone.dimensions.height - margin * 2);
    props.push({
      key: `${zone.id}-prop-${i}`,
      position: [zone.position.x + lx, 0, zone.position.y + lz],
      scale: 0.6 + rng() * 0.8,
      rotation: rng() * Math.PI * 2,
    });
  }
  return props;
}

// ---------------------------------------------------------------------------
// Renderer per biome type
// ---------------------------------------------------------------------------

const BIOME_RENDERER: Record<
  BiomeType,
  React.FC<{ zone: Zone; instances: PropInstance[] }>
> = {
  forest: ({ instances }) => (
    <>
      {instances.map((inst) => (
        <Tree
          key={inst.key}
          position={inst.position}
          scale={inst.scale}
          rotation={inst.rotation}
        />
      ))}
    </>
  ),

  swamp: ({ instances }) => (
    <>
      {instances.map((inst) => (
        <Tree
          key={inst.key}
          position={inst.position}
          scale={inst.scale * 0.7}
          rotation={inst.rotation}
        />
      ))}
    </>
  ),

  ruins: ({ instances }) => (
    <>
      {instances.map((inst) => (
        <RuinBlock
          key={inst.key}
          position={inst.position}
          scale={inst.scale}
          rotation={inst.rotation}
        />
      ))}
    </>
  ),

  cave: ({ instances }) => (
    <>
      {instances.map((inst) => (
        <CavePillar
          key={inst.key}
          position={inst.position}
          scale={inst.scale}
          rotation={inst.rotation}
        />
      ))}
    </>
  ),

  lava: ({ zone }) => <LavaOverlay zone={zone} />,

  water: ({ zone }) => <WaterOverlay zone={zone} />,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function EnvironmentProps3D({ zone, biome }: EnvironmentProps3DProps) {
  const biomeType = biome?.type;
  const foliageDensity = biome?.foliageDensity ?? 30;

  const instances = useMemo(() => {
    if (!biomeType) return [];
    // Lava and water don't use scattered props
    if (biomeType === 'lava' || biomeType === 'water') return [];
    return generateProps(zone, foliageDensity);
  }, [zone, biomeType, foliageDensity]);

  if (!biomeType) return null;

  const Renderer = BIOME_RENDERER[biomeType];
  if (!Renderer) return null;

  return <Renderer zone={zone} instances={instances} />;
}
