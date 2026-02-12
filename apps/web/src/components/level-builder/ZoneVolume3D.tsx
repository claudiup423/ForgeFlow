'use client';

import { useRef, useMemo, useState, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Edges } from '@react-three/drei';
import type { Mesh } from 'three';
import type { Zone, ZoneType } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ZONE_COLORS: Record<ZoneType, string> = {
  spawn: '#3B82F6',
  combat: '#EF4444',
  boss: '#8B5CF6',
  puzzle: '#22C55E',
  loot: '#EAB308',
  safe: '#06B6D4',
  water: '#0EA5E9',
  volcano: '#F97316',
  canyon: '#92400E',
  glacier: '#7DD3FC',
  swamp: '#65A30D',
};

const ZONE_LABEL_MAP: Record<ZoneType, string> = {
  spawn: 'SPAWN POINT',
  combat: 'COMBAT AREA',
  boss: 'BOSS ARENA',
  puzzle: 'PUZZLE ZONE',
  loot: 'LOOT ROOM',
  safe: 'SAFE ZONE',
  water: 'WATER',
  volcano: 'VOLCANO',
  canyon: 'CANYON',
  glacier: 'GLACIER',
  swamp: 'SWAMP',
};

const BOX_HEIGHT = 3;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ZoneVolume3DProps {
  zone: Zone;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ZoneVolume3D({ zone, isSelected, onSelect }: ZoneVolume3DProps) {
  const meshRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = ZONE_COLORS[zone.type] ?? '#888888';
  const labelText = zone.label || ZONE_LABEL_MAP[zone.type] || zone.type.toUpperCase();

  // Map 2D position -> 3D: position.x -> x, 0 -> y, position.y -> z
  const position3D = useMemo<[number, number, number]>(
    () => [
      zone.position.x + zone.dimensions.width / 2,
      BOX_HEIGHT / 2,
      zone.position.y + zone.dimensions.height / 2,
    ],
    [zone.position.x, zone.position.y, zone.dimensions.width, zone.dimensions.height],
  );

  const boxArgs = useMemo<[number, number, number]>(
    () => [zone.dimensions.width, BOX_HEIGHT, zone.dimensions.height],
    [zone.dimensions.width, zone.dimensions.height],
  );

  const labelPosition = useMemo<[number, number, number]>(
    () => [
      zone.position.x + zone.dimensions.width / 2,
      BOX_HEIGHT + 0.6,
      zone.position.y + zone.dimensions.height / 2,
    ],
    [zone.position.x, zone.position.y, zone.dimensions.width, zone.dimensions.height],
  );

  // Animate edge pulse on selected zones
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const edgeRef = useRef<any>(null);
  useFrame(({ clock }) => {
    if (isSelected && edgeRef.current) {
      const mat = edgeRef.current?.material;
      if (mat) {
        mat.opacity = 0.5 + Math.sin(clock.getElapsedTime() * 3) * 0.3;
      }
    }
  });

  const handleClick = useCallback(
    (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelect(zone.id);
    },
    [onSelect, zone.id],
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

  const opacity = isSelected ? 0.35 : hovered ? 0.28 : 0.2;

  return (
    <group>
      {/* Transparent volume */}
      <mesh
        ref={meshRef}
        position={position3D}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={boxArgs} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          depthWrite={false}
        />
        {/* Wireframe edges overlay */}
        <Edges
          ref={edgeRef}
          scale={1}
          threshold={15}
          color={color}
          lineWidth={isSelected ? 2 : 1}
        >
          <lineBasicMaterial
            color={color}
            transparent
            opacity={isSelected ? 0.8 : 0.5}
          />
        </Edges>
      </mesh>

      {/* Floating label */}
      <Text
        position={labelPosition}
        fontSize={0.45}
        color={color}
        anchorX="center"
        anchorY="bottom"
        outlineWidth={0.02}
        outlineColor="#000000"
        font={undefined}
      >
        {labelText}
      </Text>
    </group>
  );
}
