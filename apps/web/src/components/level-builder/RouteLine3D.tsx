'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import type { Route, RouteTerrainType } from '@forgeflow/schemas';
import { ROUTE_TERRAIN_COLORS } from '@forgeflow/schemas';
import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface RouteLine3DProps {
  route: Route;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROUTE_Y_OFFSET = 0.1;
const BRIDGE_Y_ELEVATION = 0.3;
const DEFAULT_COLOR = '#06B6D4';

const TERRAIN_3D_PULSE: Record<RouteTerrainType, { speed: number; min: number; max: number }> = {
  road:       { speed: 4, min: 0.4, max: 0.8 },
  river:      { speed: 3, min: 0.3, max: 0.9 },
  lava_flow:  { speed: 6, min: 0.2, max: 0.95 },
  bridge:     { speed: 0, min: 0.7, max: 0.7 },
  ice:        { speed: 8, min: 0.3, max: 0.7 },
  swamp_path: { speed: 2, min: 0.3, max: 0.65 },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function RouteLine3D({ route }: RouteLine3DProps) {
  const materialRef = useRef<THREE.LineBasicMaterial>(null);

  // Compute Y offset: bridges are elevated above other routes
  const yOffset = route.terrainType === 'bridge'
    ? ROUTE_Y_OFFSET + BRIDGE_Y_ELEVATION
    : ROUTE_Y_OFFSET;

  // Convert 2D route points to 3D: x -> x, yOffset -> y, y -> z
  const points3D = useMemo<[number, number, number][]>(() => {
    if (route.points.length === 0) return [];

    // If we have control points, build a smooth curve
    const hasControlPoints = route.points.some((p) => p.controlPoint1 || p.controlPoint2);

    if (hasControlPoints && route.points.length >= 2) {
      const curvePoints: [number, number, number][] = [];
      const segments = 32;

      for (let i = 0; i < route.points.length - 1; i++) {
        const current = route.points[i];
        const next = route.points[i + 1];

        const p0 = new THREE.Vector3(current.position.x, yOffset, current.position.y);
        const p3 = new THREE.Vector3(next.position.x, yOffset, next.position.y);

        const cp1 = current.controlPoint1
          ? new THREE.Vector3(current.controlPoint1.x, yOffset, current.controlPoint1.y)
          : p0.clone().lerp(p3, 0.33);
        const cp2 = next.controlPoint2
          ? new THREE.Vector3(next.controlPoint2.x, yOffset, next.controlPoint2.y)
          : p0.clone().lerp(p3, 0.66);

        const curve = new THREE.CubicBezierCurve3(p0, cp1, cp2, p3);
        const segPts = curve.getPoints(segments);

        for (let j = i === 0 ? 0 : 1; j < segPts.length; j++) {
          curvePoints.push([segPts[j].x, segPts[j].y, segPts[j].z]);
        }
      }
      return curvePoints;
    }

    // Simple linear path
    return route.points.map((p) => [p.position.x, yOffset, p.position.y] as [number, number, number]);
  }, [route.points, route.terrainType, yOffset]);

  // Terrain-specific animated pulse
  useFrame(({ clock }) => {
    if (!route.animated || !materialRef.current) return;
    const pulse = TERRAIN_3D_PULSE[route.terrainType ?? 'road'];
    if (pulse.speed === 0) {
      materialRef.current.opacity = pulse.min;
      return;
    }
    const t = clock.getElapsedTime();
    const mid = (pulse.min + pulse.max) / 2;
    const range = (pulse.max - pulse.min) / 2;
    materialRef.current.opacity = mid + Math.sin(t * pulse.speed) * range;
  });

  if (points3D.length < 2) return null;

  // Use terrain color when terrainType is set
  const color = route.terrainType
    ? ROUTE_TERRAIN_COLORS[route.terrainType]
    : route.color || DEFAULT_COLOR;

  // Scale line width proportionally for ribbon routes
  // TODO: replace with mesh ribbon for true filled ribbons in 3D
  const isRibbon = route.width != null || route.terrainType != null;
  const mainLineWidth = isRibbon ? Math.max(3, (route.width ?? 20) * 0.3) : 3;
  const glowLineWidth = isRibbon ? mainLineWidth * 2.5 : 8;

  return (
    <group>
      {/* Main route line */}
      <Line
        points={points3D}
        color={color}
        lineWidth={mainLineWidth}
        transparent
        opacity={0.85}
      />

      {/* Glow line (wider, lower opacity, emissive effect) */}
      <Line
        ref={materialRef as never}
        points={points3D}
        color={color}
        lineWidth={glowLineWidth}
        transparent
        opacity={0.25}
      />

      {/* Elevated dots at each original route point */}
      {route.points.map((point, idx) => (
        <mesh
          key={`${route.id}-pt-${idx}`}
          position={[point.position.x, yOffset + 0.05, point.position.y]}
        >
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.5}
          />
        </mesh>
      ))}
    </group>
  );
}
