import type { Route, RoutePoint, Zone, Vector2 } from '@forgeflow/schemas';
import { getZoneCenter } from './zoneGeometry';

// ---------------------------------------------------------------------------
// resolvePoints — resolve route endpoints from zone centers
// ---------------------------------------------------------------------------

/**
 * Resolve route points, replacing the first/last point positions based on
 * their link type:
 * - Zone-linked with anchor: zone.position + anchor (tracks with zone)
 * - Zone-linked without anchor: zone center (legacy fallback)
 * - Route-linked: keeps stored position (snap baked in at creation/drag time)
 * - Unlinked: keeps stored position
 */
export function resolvePoints(
  route: Route,
  zones: Record<string, Zone>,
): RoutePoint[] {
  if (route.points.length === 0) return [];

  const points = route.points.map((p) => ({ ...p, position: { ...p.position } }));

  if (route.sourceZoneId) {
    const srcZone = zones[route.sourceZoneId];
    if (srcZone) {
      if (route.sourceAnchor) {
        points[0].position = {
          x: srcZone.position.x + route.sourceAnchor.x,
          y: srcZone.position.y + route.sourceAnchor.y,
        };
      } else {
        points[0].position = getZoneCenter(srcZone);
      }
    }
  }

  if (route.targetZoneId) {
    const tgtZone = zones[route.targetZoneId];
    if (tgtZone) {
      if (route.targetAnchor) {
        points[points.length - 1].position = {
          x: tgtZone.position.x + route.targetAnchor.x,
          y: tgtZone.position.y + route.targetAnchor.y,
        };
      } else {
        points[points.length - 1].position = getZoneCenter(tgtZone);
      }
    }
  }

  return points;
}

// ---------------------------------------------------------------------------
// buildPathD — SVG path string from route points
// ---------------------------------------------------------------------------

/**
 * Build an SVG path `d` string from route points.
 * If a point has control points, we use cubic bezier (C command).
 * Otherwise we use a smooth auto-generated curve (tension 0.3).
 */
export function buildPathD(points: RoutePoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].position.x} ${points[0].position.y}`;

  const parts: string[] = [];
  parts.push(`M ${points[0].position.x} ${points[0].position.y}`);

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];

    const cp1 = prev.controlPoint2 ?? prev.controlPoint1;
    const cp2 = curr.controlPoint1 ?? curr.controlPoint2;

    if (cp1 && cp2) {
      // Full cubic bezier
      parts.push(
        `C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${curr.position.x} ${curr.position.y}`,
      );
    } else if (cp1 || cp2) {
      // Quadratic approximation
      const cp = (cp1 ?? cp2)!;
      parts.push(
        `Q ${cp.x} ${cp.y}, ${curr.position.x} ${curr.position.y}`,
      );
    } else {
      // Auto-curve: generate smooth cubic bezier based on point positions
      const dx = curr.position.x - prev.position.x;
      const dy = curr.position.y - prev.position.y;
      const tension = 0.3;
      parts.push(
        `C ${prev.position.x + dx * tension} ${prev.position.y}, ${curr.position.x - dx * tension} ${curr.position.y}, ${curr.position.x} ${curr.position.y}`,
      );
    }
  }

  return parts.join(' ');
}

// ---------------------------------------------------------------------------
// Bezier sampling helpers
// ---------------------------------------------------------------------------

function sampleCubicBezier(
  p0: Vector2, p1: Vector2, p2: Vector2, p3: Vector2, t: number,
): Vector2 {
  const u = 1 - t;
  const uu = u * u;
  const uuu = uu * u;
  const tt = t * t;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function sampleQuadraticBezier(
  p0: Vector2, p1: Vector2, p2: Vector2, t: number,
): Vector2 {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

// ---------------------------------------------------------------------------
// nearestPointOnRoute — path hit-testing via bezier sampling
// ---------------------------------------------------------------------------

const SAMPLES_PER_SEGMENT = 50;

/**
 * Find the nearest point on a route's visual path to a query point.
 * Samples bezier curves matching the same logic as `buildPathD`.
 */
export function nearestPointOnRoute(
  resolvedPoints: RoutePoint[],
  query: Vector2,
): { point: Vector2; distance: number } | null {
  if (resolvedPoints.length < 2) return null;

  let bestDist = Infinity;
  let bestPoint: Vector2 = { x: 0, y: 0 };

  for (let i = 1; i < resolvedPoints.length; i++) {
    const prev = resolvedPoints[i - 1];
    const curr = resolvedPoints[i];

    const cp1 = prev.controlPoint2 ?? prev.controlPoint1;
    const cp2 = curr.controlPoint1 ?? curr.controlPoint2;

    for (let s = 0; s <= SAMPLES_PER_SEGMENT; s++) {
      const t = s / SAMPLES_PER_SEGMENT;
      let sample: Vector2;

      if (cp1 && cp2) {
        // Cubic bezier
        sample = sampleCubicBezier(prev.position, cp1, cp2, curr.position, t);
      } else if (cp1 || cp2) {
        // Quadratic bezier
        const cp = (cp1 ?? cp2)!;
        sample = sampleQuadraticBezier(prev.position, cp, curr.position, t);
      } else {
        // Auto-curve (same as buildPathD): cubic with generated control points
        const dx = curr.position.x - prev.position.x;
        const dy = curr.position.y - prev.position.y;
        const tension = 0.3;
        const autoCp1: Vector2 = {
          x: prev.position.x + dx * tension,
          y: prev.position.y,
        };
        const autoCp2: Vector2 = {
          x: curr.position.x - dx * tension,
          y: curr.position.y,
        };
        sample = sampleCubicBezier(prev.position, autoCp1, autoCp2, curr.position, t);
      }

      const distX = sample.x - query.x;
      const distY = sample.y - query.y;
      const dist = Math.sqrt(distX * distX + distY * distY);

      if (dist < bestDist) {
        bestDist = dist;
        bestPoint = sample;
      }
    }
  }

  return { point: bestPoint, distance: bestDist };
}
