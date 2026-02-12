/**
 * Minimap — viewport mapping and coordinate conversion.
 * Pure functions, no store dependency.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MinimapBounds {
  /** World-space bounding box of all entities (with padding). */
  worldMinX: number;
  worldMinY: number;
  worldMaxX: number;
  worldMaxY: number;
  /** Width/height of the minimap in pixels. */
  mapWidth: number;
  mapHeight: number;
  /** Scale factor: minimap pixels per world unit. */
  scale: number;
}

export interface MinimapViewport {
  /** Viewport rectangle in minimap pixel coordinates. */
  x: number;
  y: number;
  width: number;
  height: number;
}

// ---------------------------------------------------------------------------
// Compute minimap layout
// ---------------------------------------------------------------------------

/**
 * Calculate the minimap bounds that fit all entities, with padding.
 */
export function computeMinimapBounds(
  entities: { x: number; y: number; width: number; height: number }[],
  minimapSize: number,
  padding: number = 50,
): MinimapBounds {
  if (entities.length === 0) {
    return {
      worldMinX: 0,
      worldMinY: 0,
      worldMaxX: 1000,
      worldMaxY: 1000,
      mapWidth: minimapSize,
      mapHeight: minimapSize,
      scale: minimapSize / 1000,
    };
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const e of entities) {
    minX = Math.min(minX, e.x);
    minY = Math.min(minY, e.y);
    maxX = Math.max(maxX, e.x + e.width);
    maxY = Math.max(maxY, e.y + e.height);
  }

  minX -= padding;
  minY -= padding;
  maxX += padding;
  maxY += padding;

  const worldW = maxX - minX;
  const worldH = maxY - minY;
  const aspect = worldW / worldH;

  let mapWidth: number, mapHeight: number;
  if (aspect > 1) {
    mapWidth = minimapSize;
    mapHeight = minimapSize / aspect;
  } else {
    mapHeight = minimapSize;
    mapWidth = minimapSize * aspect;
  }

  const scale = mapWidth / worldW;

  return {
    worldMinX: minX,
    worldMinY: minY,
    worldMaxX: maxX,
    worldMaxY: maxY,
    mapWidth,
    mapHeight,
    scale,
  };
}

// ---------------------------------------------------------------------------
// Coordinate conversion
// ---------------------------------------------------------------------------

/** Convert a world-space coordinate to minimap pixel coordinate. */
export function worldToMinimap(
  worldX: number,
  worldY: number,
  bounds: MinimapBounds,
): { x: number; y: number } {
  return {
    x: (worldX - bounds.worldMinX) * bounds.scale,
    y: (worldY - bounds.worldMinY) * bounds.scale,
  };
}

/** Convert a minimap pixel coordinate to world-space. */
export function minimapToWorld(
  mapX: number,
  mapY: number,
  bounds: MinimapBounds,
): { x: number; y: number } {
  return {
    x: mapX / bounds.scale + bounds.worldMinX,
    y: mapY / bounds.scale + bounds.worldMinY,
  };
}

// ---------------------------------------------------------------------------
// Viewport rectangle
// ---------------------------------------------------------------------------

/**
 * Compute the viewport rectangle in minimap pixel coordinates.
 */
export function computeMinimapViewport(
  canvasWidth: number,
  canvasHeight: number,
  zoom: number,
  panOffset: { x: number; y: number },
  bounds: MinimapBounds,
): MinimapViewport {
  const invZoom = 1 / zoom;
  const worldX = -panOffset.x * invZoom;
  const worldY = -panOffset.y * invZoom;
  const worldW = canvasWidth * invZoom;
  const worldH = canvasHeight * invZoom;

  const topLeft = worldToMinimap(worldX, worldY, bounds);
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: worldW * bounds.scale,
    height: worldH * bounds.scale,
  };
}
