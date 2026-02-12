/**
 * Spatial index — grid-based spatial lookup for fast viewport culling
 * and entity proximity queries.
 *
 * Pure functions + a lightweight class, no store dependency.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AABB {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface SpatialEntry {
  id: string;
  bounds: AABB;
}

// ---------------------------------------------------------------------------
// Grid-based spatial index
// ---------------------------------------------------------------------------

/**
 * Simple cell-based spatial index. Entities are inserted into all cells
 * their bounding box overlaps. Queries return all entities whose cells
 * overlap the query region.
 *
 * Cell size should be ~ average entity size for best performance.
 */
export class SpatialGrid {
  private cellSize: number;
  private cells = new Map<string, Set<string>>();
  private entries = new Map<string, AABB>();

  constructor(cellSize: number = 256) {
    this.cellSize = cellSize;
  }

  private cellKey(cx: number, cy: number): string {
    return `${cx},${cy}`;
  }

  private boundsToRange(bounds: AABB): { x0: number; y0: number; x1: number; y1: number } {
    return {
      x0: Math.floor(bounds.minX / this.cellSize),
      y0: Math.floor(bounds.minY / this.cellSize),
      x1: Math.floor(bounds.maxX / this.cellSize),
      y1: Math.floor(bounds.maxY / this.cellSize),
    };
  }

  /** Insert or update an entry. */
  insert(id: string, bounds: AABB): void {
    // Remove old entry first if it exists
    this.remove(id);

    this.entries.set(id, bounds);
    const range = this.boundsToRange(bounds);

    for (let cx = range.x0; cx <= range.x1; cx++) {
      for (let cy = range.y0; cy <= range.y1; cy++) {
        const key = this.cellKey(cx, cy);
        let cell = this.cells.get(key);
        if (!cell) {
          cell = new Set();
          this.cells.set(key, cell);
        }
        cell.add(id);
      }
    }
  }

  /** Remove an entry. */
  remove(id: string): void {
    const bounds = this.entries.get(id);
    if (!bounds) return;

    const range = this.boundsToRange(bounds);
    for (let cx = range.x0; cx <= range.x1; cx++) {
      for (let cy = range.y0; cy <= range.y1; cy++) {
        const key = this.cellKey(cx, cy);
        const cell = this.cells.get(key);
        if (cell) {
          cell.delete(id);
          if (cell.size === 0) this.cells.delete(key);
        }
      }
    }

    this.entries.delete(id);
  }

  /** Query all entries that overlap the given AABB. */
  query(region: AABB): string[] {
    const seen = new Set<string>();
    const range = this.boundsToRange(region);

    for (let cx = range.x0; cx <= range.x1; cx++) {
      for (let cy = range.y0; cy <= range.y1; cy++) {
        const cell = this.cells.get(this.cellKey(cx, cy));
        if (cell) {
          for (const id of cell) {
            if (!seen.has(id)) {
              // Fine-grained AABB check
              const bounds = this.entries.get(id)!;
              if (aabbOverlap(bounds, region)) {
                seen.add(id);
              }
            }
          }
        }
      }
    }

    return Array.from(seen);
  }

  /** Number of tracked entries. */
  get size(): number {
    return this.entries.size;
  }

  /** Clear all entries. */
  clear(): void {
    this.cells.clear();
    this.entries.clear();
  }
}

// ---------------------------------------------------------------------------
// Viewport culling helpers
// ---------------------------------------------------------------------------

/** Check if two AABBs overlap. */
export function aabbOverlap(a: AABB, b: AABB): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

/**
 * Compute the viewport AABB in world coordinates.
 * Adds a margin so entities near edges aren't clipped during pan.
 */
export function viewportToWorldAABB(
  canvasWidth: number,
  canvasHeight: number,
  zoom: number,
  panOffset: { x: number; y: number },
  margin: number = 100,
): AABB {
  const invZoom = 1 / zoom;
  return {
    minX: -panOffset.x * invZoom - margin,
    minY: -panOffset.y * invZoom - margin,
    maxX: (-panOffset.x + canvasWidth) * invZoom + margin,
    maxY: (-panOffset.y + canvasHeight) * invZoom + margin,
  };
}

/**
 * Cull a list of zone-like entities to only those visible in the viewport.
 * Fast path for small lists, spatial index for large lists.
 */
export function cullEntities<T extends { id: string; position: { x: number; y: number }; dimensions: { width: number; height: number } }>(
  entities: T[],
  viewport: AABB,
): T[] {
  // For small counts, brute force is fine
  if (entities.length <= 100) {
    return entities.filter((e) =>
      aabbOverlap(
        { minX: e.position.x, minY: e.position.y, maxX: e.position.x + e.dimensions.width, maxY: e.position.y + e.dimensions.height },
        viewport,
      ),
    );
  }

  // For large counts, use spatial grid
  const grid = new SpatialGrid(256);
  for (const e of entities) {
    grid.insert(e.id, {
      minX: e.position.x,
      minY: e.position.y,
      maxX: e.position.x + e.dimensions.width,
      maxY: e.position.y + e.dimensions.height,
    });
  }

  const visibleIds = new Set(grid.query(viewport));
  return entities.filter((e) => visibleIds.has(e.id));
}

/**
 * Cull point entities (POIs) to those visible in the viewport.
 */
export function cullPoints<T extends { id: string; position: { x: number; y: number } }>(
  entities: T[],
  viewport: AABB,
): T[] {
  return entities.filter((e) =>
    e.position.x >= viewport.minX &&
    e.position.x <= viewport.maxX &&
    e.position.y >= viewport.minY &&
    e.position.y <= viewport.maxY,
  );
}
