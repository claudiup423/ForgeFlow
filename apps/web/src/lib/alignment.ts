/**
 * Alignment and distribution — pure functions for layout helpers.
 * Operates on position/dimension tuples, returns new positions.
 */

export interface AlignableEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AlignmentOp =
  | 'align-left'
  | 'align-right'
  | 'align-top'
  | 'align-bottom'
  | 'align-center-h'
  | 'align-center-v'
  | 'distribute-h'
  | 'distribute-v'
  | 'equal-spacing-h'
  | 'equal-spacing-v'
  | 'match-width'
  | 'match-height';

export interface PositionUpdate {
  id: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
}

// ---------------------------------------------------------------------------
// Alignment
// ---------------------------------------------------------------------------

export function alignLeft(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const minX = Math.min(...entities.map((e) => e.x));
  return entities.map((e) => ({ id: e.id, x: minX, y: e.y }));
}

export function alignRight(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const maxRight = Math.max(...entities.map((e) => e.x + e.width));
  return entities.map((e) => ({ id: e.id, x: maxRight - e.width, y: e.y }));
}

export function alignTop(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const minY = Math.min(...entities.map((e) => e.y));
  return entities.map((e) => ({ id: e.id, x: e.x, y: minY }));
}

export function alignBottom(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const maxBottom = Math.max(...entities.map((e) => e.y + e.height));
  return entities.map((e) => ({ id: e.id, x: e.x, y: maxBottom - e.height }));
}

export function alignCenterH(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const centers = entities.map((e) => e.x + e.width / 2);
  const avgCenter = centers.reduce((a, b) => a + b, 0) / centers.length;
  return entities.map((e) => ({ id: e.id, x: avgCenter - e.width / 2, y: e.y }));
}

export function alignCenterV(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const centers = entities.map((e) => e.y + e.height / 2);
  const avgCenter = centers.reduce((a, b) => a + b, 0) / centers.length;
  return entities.map((e) => ({ id: e.id, x: e.x, y: avgCenter - e.height / 2 }));
}

// ---------------------------------------------------------------------------
// Distribution
// ---------------------------------------------------------------------------

export function distributeH(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 3) return [];
  const sorted = [...entities].sort((a, b) => a.x - b.x);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const totalSpan = (last.x + last.width) - first.x;
  const totalEntityWidth = sorted.reduce((s, e) => s + e.width, 0);
  const gap = (totalSpan - totalEntityWidth) / (sorted.length - 1);

  let currentX = first.x;
  return sorted.map((e) => {
    const update = { id: e.id, x: currentX, y: e.y };
    currentX += e.width + gap;
    return update;
  });
}

export function distributeV(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 3) return [];
  const sorted = [...entities].sort((a, b) => a.y - b.y);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const totalSpan = (last.y + last.height) - first.y;
  const totalEntityHeight = sorted.reduce((s, e) => s + e.height, 0);
  const gap = (totalSpan - totalEntityHeight) / (sorted.length - 1);

  let currentY = first.y;
  return sorted.map((e) => {
    const update = { id: e.id, x: e.x, y: currentY };
    currentY += e.height + gap;
    return update;
  });
}

// ---------------------------------------------------------------------------
// Match size
// ---------------------------------------------------------------------------

export function matchWidth(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const maxW = Math.max(...entities.map((e) => e.width));
  return entities.map((e) => ({ id: e.id, x: e.x, y: e.y, width: maxW }));
}

export function matchHeight(entities: AlignableEntity[]): PositionUpdate[] {
  if (entities.length < 2) return [];
  const maxH = Math.max(...entities.map((e) => e.height));
  return entities.map((e) => ({ id: e.id, x: e.x, y: e.y, height: maxH }));
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

export function applyAlignment(
  op: AlignmentOp,
  entities: AlignableEntity[],
): PositionUpdate[] {
  switch (op) {
    case 'align-left': return alignLeft(entities);
    case 'align-right': return alignRight(entities);
    case 'align-top': return alignTop(entities);
    case 'align-bottom': return alignBottom(entities);
    case 'align-center-h': return alignCenterH(entities);
    case 'align-center-v': return alignCenterV(entities);
    case 'distribute-h': return distributeH(entities);
    case 'distribute-v': return distributeV(entities);
    case 'equal-spacing-h': return distributeH(entities); // same logic
    case 'equal-spacing-v': return distributeV(entities);
    case 'match-width': return matchWidth(entities);
    case 'match-height': return matchHeight(entities);
  }
}
