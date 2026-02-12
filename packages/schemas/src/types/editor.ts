export const EDITOR_STEPS = ['layout', 'biomes', '3d-preview', 'validate', 'export'] as const;
export type EditorStep = typeof EDITOR_STEPS[number];

export const EDITOR_TOOLS = ['select', 'zone', 'poi', 'route', 'objective', 'eraser'] as const;
export type EditorTool = typeof EDITOR_TOOLS[number];

export type SelectionType = 'zone' | 'poi' | 'route';

export interface SelectionState {
  selectedIds: string[];
  selectionType: SelectionType | null;
  isMultiSelect: boolean;
}

export interface EditorConfig {
  gridSize: number;
  snapToGrid: boolean;
  showGrid: boolean;
  showLabels: boolean;
  showRoutes: boolean;
}
