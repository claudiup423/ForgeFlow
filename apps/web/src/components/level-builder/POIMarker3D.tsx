'use client';

import { useRef, useState, useMemo, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text } from '@react-three/drei';
import type { Mesh, MeshStandardMaterial } from 'three';
import type { POI, POIType } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const POI_VISUAL: Record<
  POIType,
  { color: string; emissive: string; label: string }
> = {
  enemy_spawn: {
    color: '#EF4444',
    emissive: '#991B1B',
    label: 'Enemy',
  },
  trap: {
    color: '#6B7280',
    emissive: '#374151',
    label: 'Trap',
  },
  chest: {
    color: '#EAB308',
    emissive: '#854D0E',
    label: 'Chest',
  },
  objective: {
    color: '#3B82F6',
    emissive: '#1E3A8A',
    label: 'Objective',
  },
  wall: {
    color: '#78716C',
    emissive: '#44403C',
    label: 'Wall',
  },
  cover: {
    color: '#A3A3A3',
    emissive: '#525252',
    label: 'Cover',
  },
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface POIMarker3DProps {
  poi: POI;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

// ---------------------------------------------------------------------------
// Sub-components for each POI type geometry
// ---------------------------------------------------------------------------

function EnemySpawnGeometry() {
  return (
    <>
      {/* Capsule = cylinder body + two hemispheres approximated by a capsule geometry */}
      <capsuleGeometry args={[0.2, 0.5, 4, 8]} />
    </>
  );
}

function TrapGeometry() {
  return <boxGeometry args={[0.4, 0.2, 0.4]} />;
}

function ChestGeometry() {
  return <boxGeometry args={[0.45, 0.3, 0.3]} />;
}

function ObjectiveGeometry() {
  return <coneGeometry args={[0.25, 0.6, 6]} />;
}

function WallGeometry() {
  return <boxGeometry args={[0.6, 0.8, 0.15]} />;
}

function CoverGeometry() {
  return <boxGeometry args={[0.5, 0.4, 0.3]} />;
}

const GEOMETRY_MAP: Record<POIType, React.FC> = {
  enemy_spawn: EnemySpawnGeometry,
  trap: TrapGeometry,
  chest: ChestGeometry,
  objective: ObjectiveGeometry,
  wall: WallGeometry,
  cover: CoverGeometry,
};

// Height offsets so every POI sits at ground level correctly
const Y_OFFSET: Record<POIType, number> = {
  enemy_spawn: 0.45,
  trap: 0.1,
  chest: 0.15,
  objective: 0.3,
  wall: 0.4,
  cover: 0.2,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function POIMarker3D({ poi, isSelected, onSelect }: POIMarker3DProps) {
  const meshRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const visual = POI_VISUAL[poi.type];
  const GeometryComponent = GEOMETRY_MAP[poi.type];
  const yOffset = Y_OFFSET[poi.type];

  const position3D = useMemo<[number, number, number]>(
    () => [poi.position.x, yOffset, poi.position.y],
    [poi.position.x, poi.position.y, yOffset],
  );

  const markerPosition = useMemo<[number, number, number]>(
    () => [poi.position.x, yOffset + 0.8, poi.position.y],
    [poi.position.x, poi.position.y, yOffset],
  );

  const labelPosition = useMemo<[number, number, number]>(
    () => [poi.position.x, yOffset + 1.3, poi.position.y],
    [poi.position.x, poi.position.y, yOffset],
  );

  // Hover emissive glow animation
  useFrame(() => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as MeshStandardMaterial;
    if (!mat.emissive) return;

    const targetIntensity = hovered || isSelected ? 0.6 : 0;
    mat.emissiveIntensity += (targetIntensity - mat.emissiveIntensity) * 0.1;
  });

  const handleClick = useCallback(
    (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelect(poi.id);
    },
    [onSelect, poi.id],
  );

  const handlePointerOver = useCallback(
    (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHovered(true);
      document.body.style.cursor = 'pointer';
    },
    [],
  );

  const handlePointerOut = useCallback(() => {
    setHovered(false);
    document.body.style.cursor = 'auto';
  }, []);

  return (
    <group>
      {/* Main POI mesh */}
      <mesh
        ref={meshRef}
        position={position3D}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        castShadow
      >
        <GeometryComponent />
        <meshStandardMaterial
          color={visual.color}
          emissive={visual.emissive}
          emissiveIntensity={0}
          roughness={0.4}
          metalness={0.2}
        />
      </mesh>

      {/* Floating cyan marker sphere with "?" */}
      <Billboard position={markerPosition} follow lockX={false} lockY={false} lockZ={false}>
        <mesh>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial
            color="#06B6D4"
            emissive="#06B6D4"
            emissiveIntensity={0.3}
            transparent
            opacity={0.85}
          />
        </mesh>
        <Text
          fontSize={0.16}
          color="#FFFFFF"
          anchorX="center"
          anchorY="middle"
          position={[0, 0, 0.15]}
        >
          ?
        </Text>
      </Billboard>

      {/* Label */}
      <Billboard position={labelPosition} follow lockX={false} lockY={false} lockZ={false}>
        <Text
          fontSize={0.22}
          color={visual.color}
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.015}
          outlineColor="#000000"
        >
          {poi.label || visual.label}
        </Text>
      </Billboard>
    </group>
  );
}
