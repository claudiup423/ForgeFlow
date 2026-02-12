import type { Zone, Vector2 } from '@forgeflow/schemas';

/**
 * Compute the visual center of a zone based on its shape.
 * - Rectangle: top-left + half dimensions
 * - Circle: position IS center
 * - Polygon: top-left + half dimensions (bounding box center)
 */
export function getZoneCenter(zone: Zone): Vector2 {
  const shape = zone.shape ?? 'rectangle';
  if (shape === 'circle') {
    return { x: zone.position.x, y: zone.position.y };
  }
  // rectangle and polygon: position is top-left of bounding box
  return {
    x: zone.position.x + zone.dimensions.width / 2,
    y: zone.position.y + zone.dimensions.height / 2,
  };
}

/**
 * Test whether a point (px, py) lies inside a zone, accounting for shape.
 */
export function isPointInZone(px: number, py: number, zone: Zone): boolean {
  const shape = zone.shape ?? 'rectangle';

  if (shape === 'rectangle') {
    return (
      px >= zone.position.x &&
      px <= zone.position.x + zone.dimensions.width &&
      py >= zone.position.y &&
      py <= zone.position.y + zone.dimensions.height
    );
  }

  if (shape === 'circle') {
    const r = zone.radius ?? zone.dimensions.width / 2;
    const dx = px - zone.position.x;
    const dy = py - zone.position.y;
    return dx * dx + dy * dy <= r * r;
  }

  if (shape === 'polygon' && zone.vertices && zone.vertices.length >= 3) {
    // Convert local vertices to world coords
    const worldVerts = zone.vertices.map((v) => ({
      x: zone.position.x + v.x,
      y: zone.position.y + v.y,
    }));
    return isPointInPolygon(px, py, worldVerts);
  }

  // Fallback: AABB
  return (
    px >= zone.position.x &&
    px <= zone.position.x + zone.dimensions.width &&
    py >= zone.position.y &&
    py <= zone.position.y + zone.dimensions.height
  );
}

/**
 * Standard ray-casting algorithm to test if a point is inside a polygon.
 */
export function isPointInPolygon(px: number, py: number, vertices: Vector2[]): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i].x, yi = vertices[i].y;
    const xj = vertices[j].x, yj = vertices[j].y;

    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Compute the axis-aligned bounding box of a set of vertices.
 */
export function computePolygonBounds(vertices: Vector2[]): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  if (vertices.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  let minX = vertices[0].x;
  let minY = vertices[0].y;
  let maxX = vertices[0].x;
  let maxY = vertices[0].y;

  for (let i = 1; i < vertices.length; i++) {
    if (vertices[i].x < minX) minX = vertices[i].x;
    if (vertices[i].y < minY) minY = vertices[i].y;
    if (vertices[i].x > maxX) maxX = vertices[i].x;
    if (vertices[i].y > maxY) maxY = vertices[i].y;
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
