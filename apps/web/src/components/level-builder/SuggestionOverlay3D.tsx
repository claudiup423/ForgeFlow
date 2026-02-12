'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text, Line } from '@react-three/drei';
import type { MeshStandardMaterial, Mesh } from 'three';
import type {
  SuggestionAction,
  AddZonePayload,
  RemoveEnemyPayload,
  AddCoverPayload,
  AdjustRoutePayload,
} from '@forgeflow/schemas';
import type { POI } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface SuggestionOverlay3DProps {
  suggestions: SuggestionAction[];
  pois: Record<string, POI>;
}

// ---------------------------------------------------------------------------
// Ghost zone wireframe for "add_zone"
// ---------------------------------------------------------------------------

function AddZoneGhost({ action }: { action: SuggestionAction }) {
  const meshRef = useRef<Mesh>(null);
  const payload = action.payload as AddZonePayload;

  const position = useMemo<[number, number, number]>(
    () => [
      payload.position.x + payload.dimensions.width / 2,
      1.5,
      payload.position.y + payload.dimensions.height / 2,
    ],
    [payload.position.x, payload.position.y, payload.dimensions.width, payload.dimensions.height],
  );

  const labelPos = useMemo<[number, number, number]>(
    () => [position[0], 3.5, position[2]],
    [position],
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as MeshStandardMaterial;
    mat.opacity = 0.15 + Math.sin(clock.getElapsedTime() * 2.5) * 0.1;
  });

  return (
    <group>
      <mesh ref={meshRef} position={position}>
        <boxGeometry args={[payload.dimensions.width, 3, payload.dimensions.height]} />
        <meshStandardMaterial
          color="#22C55E"
          transparent
          opacity={0.2}
          wireframe
          depthWrite={false}
        />
      </mesh>

      <Billboard position={labelPos} follow lockX={false} lockY={false} lockZ={false}>
        <Text
          fontSize={0.3}
          color="#22C55E"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.015}
          outlineColor="#000000"
        >
          {`+ ${payload.label || action.description}`}
        </Text>
      </Billboard>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Red X billboard for "remove_enemy"
// ---------------------------------------------------------------------------

function RemoveEnemyMarker({
  action,
  pois,
}: {
  action: SuggestionAction;
  pois: Record<string, POI>;
}) {
  const payload = action.payload as RemoveEnemyPayload;
  const poi = pois[payload.poiId];
  if (!poi) return null;

  const position = useMemo<[number, number, number]>(
    () => [poi.position.x, 1.2, poi.position.y],
    [poi.position.x, poi.position.y],
  );

  return (
    <Billboard position={position} follow lockX={false} lockY={false} lockZ={false}>
      <Text
        fontSize={0.6}
        color="#EF4444"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.03}
        outlineColor="#000000"
      >
        X
      </Text>
      <Text
        fontSize={0.2}
        color="#EF4444"
        anchorX="center"
        anchorY="top"
        position={[0, -0.45, 0]}
        outlineWidth={0.012}
        outlineColor="#000000"
      >
        {action.description}
      </Text>
    </Billboard>
  );
}

// ---------------------------------------------------------------------------
// Green ghost cube for "add_cover"
// ---------------------------------------------------------------------------

function AddCoverGhost({ action }: { action: SuggestionAction }) {
  const meshRef = useRef<Mesh>(null);
  const payload = action.payload as AddCoverPayload;

  const position = useMemo<[number, number, number]>(
    () => [payload.position.x, 0.4, payload.position.y],
    [payload.position.x, payload.position.y],
  );

  const labelPos = useMemo<[number, number, number]>(
    () => [payload.position.x, 1.2, payload.position.y],
    [payload.position.x, payload.position.y],
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as MeshStandardMaterial;
    mat.opacity = 0.25 + Math.sin(clock.getElapsedTime() * 3) * 0.15;
  });

  return (
    <group>
      <mesh ref={meshRef} position={position}>
        <boxGeometry args={[0.6, 0.8, 0.6]} />
        <meshStandardMaterial
          color="#22C55E"
          transparent
          opacity={0.3}
          depthWrite={false}
          emissive="#22C55E"
          emissiveIntensity={0.15}
        />
      </mesh>
      <Billboard position={labelPos} follow lockX={false} lockY={false} lockZ={false}>
        <Text
          fontSize={0.2}
          color="#22C55E"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.012}
          outlineColor="#000000"
        >
          {`+ Cover (${payload.coverType})`}
        </Text>
      </Billboard>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Green dashed line for "adjust_route"
// ---------------------------------------------------------------------------

function AdjustRoutePreview({ action }: { action: SuggestionAction }) {
  const payload = action.payload as AdjustRoutePayload;

  const points3D = useMemo<[number, number, number][]>(
    () =>
      payload.newPoints.map((pt) => [pt.position.x, 0.15, pt.position.y] as [number, number, number]),
    [payload.newPoints],
  );

  if (points3D.length < 2) return null;

  return (
    <group>
      <Line
        points={points3D}
        color="#22C55E"
        lineWidth={2}
        dashed
        dashSize={0.3}
        dashScale={1}
        gapSize={0.15}
        transparent
        opacity={0.7}
      />
      {/* Label at midpoint */}
      {points3D.length >= 2 && (
        <Billboard
          position={[
            (points3D[0][0] + points3D[points3D.length - 1][0]) / 2,
            0.6,
            (points3D[0][2] + points3D[points3D.length - 1][2]) / 2,
          ]}
          follow
          lockX={false}
          lockY={false}
          lockZ={false}
        >
          <Text
            fontSize={0.2}
            color="#22C55E"
            anchorX="center"
            anchorY="bottom"
            outlineWidth={0.012}
            outlineColor="#000000"
          >
            {action.description}
          </Text>
        </Billboard>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function SuggestionOverlay3D({ suggestions, pois }: SuggestionOverlay3DProps) {
  if (suggestions.length === 0) return null;

  return (
    <group>
      {suggestions.map((action) => {
        switch (action.type) {
          case 'add_zone':
            return <AddZoneGhost key={action.id} action={action} />;
          case 'remove_enemy':
            return <RemoveEnemyMarker key={action.id} action={action} pois={pois} />;
          case 'add_cover':
            return <AddCoverGhost key={action.id} action={action} />;
          case 'adjust_route':
            return <AdjustRoutePreview key={action.id} action={action} />;
          default:
            return null;
        }
      })}
    </group>
  );
}
