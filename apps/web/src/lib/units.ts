/**
 * Unit system — conversion between editor units and real-world measurements.
 * Pure functions, no store dependency.
 *
 * Default: 1 editor unit = 1 meter.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type UnitSystem = 'metric' | 'imperial';

export interface UnitConfig {
  /** How many real-world meters one editor unit represents. */
  unitsPerMeter: number;
  /** Display system. */
  system: UnitSystem;
}

export const DEFAULT_UNIT_CONFIG: UnitConfig = {
  unitsPerMeter: 1,
  system: 'metric',
};

// ---------------------------------------------------------------------------
// Core conversions
// ---------------------------------------------------------------------------

/** Convert editor units to meters. */
export function toMeters(editorUnits: number, config: UnitConfig): number {
  return editorUnits / config.unitsPerMeter;
}

/** Convert meters to editor units. */
export function fromMeters(meters: number, config: UnitConfig): number {
  return meters * config.unitsPerMeter;
}

/** Convert editor units to feet. */
export function toFeet(editorUnits: number, config: UnitConfig): number {
  return toMeters(editorUnits, config) * 3.28084;
}

/** Convert feet to editor units. */
export function fromFeet(feet: number, config: UnitConfig): number {
  return fromMeters(feet / 3.28084, config);
}

// ---------------------------------------------------------------------------
// Area conversions
// ---------------------------------------------------------------------------

/** Convert editor area (units²) to square meters. */
export function toSquareMeters(editorArea: number, config: UnitConfig): number {
  const scale = 1 / config.unitsPerMeter;
  return editorArea * scale * scale;
}

/** Convert editor area (units²) to square feet. */
export function toSquareFeet(editorArea: number, config: UnitConfig): number {
  return toSquareMeters(editorArea, config) * 10.7639;
}

// ---------------------------------------------------------------------------
// Distance between two points
// ---------------------------------------------------------------------------

export function distance(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Distance in real-world units between two editor-space points. */
export function realDistance(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  config: UnitConfig,
): number {
  const d = distance(x1, y1, x2, y2);
  return config.system === 'metric' ? toMeters(d, config) : toFeet(d, config);
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

/** Format a length value with its unit suffix. */
export function formatLength(editorUnits: number, config: UnitConfig): string {
  if (config.system === 'metric') {
    const m = toMeters(editorUnits, config);
    if (m >= 1000) return `${(m / 1000).toFixed(1)} km`;
    if (m < 0.01) return `${(m * 1000).toFixed(1)} mm`;
    if (m < 1) return `${(m * 100).toFixed(1)} cm`;
    return `${m.toFixed(1)} m`;
  }
  const ft = toFeet(editorUnits, config);
  if (ft >= 5280) return `${(ft / 5280).toFixed(1)} mi`;
  if (ft < 1) return `${(ft * 12).toFixed(1)} in`;
  return `${ft.toFixed(1)} ft`;
}

/** Format an area value with its unit suffix. */
export function formatArea(editorArea: number, config: UnitConfig): string {
  if (config.system === 'metric') {
    const sqm = toSquareMeters(editorArea, config);
    if (sqm >= 1_000_000) return `${(sqm / 1_000_000).toFixed(1)} km²`;
    return `${sqm.toFixed(1)} m²`;
  }
  const sqft = toSquareFeet(editorArea, config);
  if (sqft >= 43_560) return `${(sqft / 43_560).toFixed(1)} ac`;
  return `${sqft.toFixed(1)} ft²`;
}

// ---------------------------------------------------------------------------
// Scale presets
// ---------------------------------------------------------------------------

/** Common unitsPerMeter presets for game engines. */
export const SCALE_PRESETS: { label: string; unitsPerMeter: number }[] = [
  { label: '1 unit = 1 m (default)', unitsPerMeter: 1 },
  { label: '1 unit = 1 cm (Unreal)', unitsPerMeter: 100 },
  { label: '1 unit = 10 cm', unitsPerMeter: 10 },
  { label: '1 unit = 1 ft', unitsPerMeter: 3.28084 },
];
