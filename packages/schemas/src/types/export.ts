export const EXPORT_FORMATS = ['unreal', 'unity', 'glb'] as const;
export type ExportFormat = typeof EXPORT_FORMATS[number];

export interface ExportRequest {
  levelId: string;
  versionId: string;
  format: ExportFormat;
  options?: ExportOptions;
}

export interface ExportOptions {
  includeMetadata: boolean;
  includeBiomes: boolean;
  scale: number;
}

export interface ExportResult {
  format: ExportFormat;
  filename: string;
  url: string;
  size: number;
  createdAt: string;
}
