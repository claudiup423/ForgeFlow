'use client';

import { useCallback, useState } from 'react';
import { cn } from '@/lib/cn';
import { useEditorStore } from '@/store';
import { Panel, Button, Toggle } from '@/components/ui';
import { api } from '@/lib/api';
import {
  Download,
  FileJson,
  Box,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Gamepad2,
} from 'lucide-react';

type ExportFormat = 'unreal' | 'unity' | 'glb';

interface ExportFormatOption {
  id: ExportFormat;
  label: string;
  description: string;
  icon: typeof FileJson;
  extension: string;
}

const EXPORT_FORMATS: ExportFormatOption[] = [
  {
    id: 'unreal',
    label: 'Unreal Engine',
    description: 'JSON level specification for Unreal Engine import',
    icon: Gamepad2,
    extension: '.json',
  },
  {
    id: 'unity',
    label: 'Unity',
    description: 'JSON level specification for Unity SceneManager',
    icon: Box,
    extension: '.json',
  },
  {
    id: 'glb',
    label: 'GLB Scene',
    description: '3D scene file (glTF Binary) with geometry and materials',
    icon: Box,
    extension: '.glb',
  },
];

export function ExportPanel() {
  const zones = useEditorStore((s) => s.zones);
  const pois = useEditorStore((s) => s.pois);
  const routes = useEditorStore((s) => s.routes);
  const biomes = useEditorStore((s) => s.biomes);
  const validationReport = useEditorStore((s) => s.validationReport);

  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('unreal');
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [includeBiomes, setIncludeBiomes] = useState(true);
  const [scale, setScale] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<{ filename: string; size: number } | null>(null);

  const validationChecks = useEditorStore((s) => s.validationChecks);

  const hasValidation = validationReport !== null;
  const validationPassed = validationReport?.overallStatus !== 'fail';
  const hasCriticalErrors = validationChecks.some(
    (c) => c.status === 'fail' && c.severity === 'error',
  );
  const zoneCount = Object.keys(zones).length;
  const canExport = zoneCount > 0 && !hasCriticalErrors;

  const handleExport = useCallback(async () => {
    setExporting(true);
    setExportResult(null);

    try {
      const exportRequest = {
        levelId: 'current',
        versionId: 'v1',
        format: selectedFormat,
        options: {
          includeMetadata,
          includeBiomes,
          scale,
        },
      };

      if (selectedFormat === 'glb') {
        const blob = await api.downloadBlob('/v1/level/export', {
          ...exportRequest,
          levelSpec: {
            level: {
              id: 'current',
              name: 'Current Level',
              description: '',
              projectId: 'default',
              currentVersionId: 'v1',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            version: {
              id: 'v1',
              levelId: 'current',
              version: 1,
              zones: Object.values(zones),
              pois: Object.values(pois),
              routes: Object.values(routes),
              biomes: Object.values(biomes),
              gridSize: { columns: 20, rows: 20 },
              createdAt: new Date().toISOString(),
            },
          },
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `level-export.${selectedFormat}`;
        a.click();
        URL.revokeObjectURL(url);

        setExportResult({ filename: `level-export.glb`, size: blob.size });
      } else {
        // JSON export - generate client-side
        const levelSpec = {
          level: {
            id: 'current',
            name: 'Current Level',
            description: '',
            projectId: 'default',
            currentVersionId: 'v1',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          version: {
            id: 'v1',
            levelId: 'current',
            version: 1,
            zones: Object.values(zones),
            pois: Object.values(pois),
            routes: Object.values(routes),
            biomes: includeBiomes ? Object.values(biomes) : [],
            gridSize: { columns: 20, rows: 20 },
            createdAt: new Date().toISOString(),
          },
        };

        const exportData =
          selectedFormat === 'unreal'
            ? generateUnrealExport(levelSpec, { includeMetadata, scale })
            : generateUnityExport(levelSpec, { includeMetadata, scale });

        const json = JSON.stringify(exportData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `level-export-${selectedFormat}${EXPORT_FORMATS.find((f) => f.id === selectedFormat)?.extension}`;
        a.click();
        URL.revokeObjectURL(url);

        setExportResult({
          filename: `level-export-${selectedFormat}.json`,
          size: blob.size,
        });
      }
    } catch {
      // Fallback: client-side JSON export
      const fallbackData = {
        format: selectedFormat,
        zones: Object.values(zones),
        pois: Object.values(pois),
        routes: Object.values(routes),
        biomes: includeBiomes ? Object.values(biomes) : [],
        exportedAt: new Date().toISOString(),
      };
      const json = JSON.stringify(fallbackData, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `level-export-${selectedFormat}.json`;
      a.click();
      URL.revokeObjectURL(url);

      setExportResult({
        filename: `level-export-${selectedFormat}.json`,
        size: blob.size,
      });
    } finally {
      setExporting(false);
    }
  }, [selectedFormat, includeMetadata, includeBiomes, scale, zones, pois, routes, biomes]);

  return (
    <div className="p-4 space-y-6 max-w-2xl mx-auto">
      <h3 className="text-sm font-semibold text-text flex items-center gap-2">
        <Download size={16} className="text-primary" />
        Export Level
      </h3>

      {/* Validation Status */}
      <Panel glass>
        <div className="flex items-center gap-3">
          {hasValidation ? (
            validationPassed ? (
              <>
                <CheckCircle size={20} className="text-success shrink-0" />
                <div>
                  <div className="text-sm text-text">Validation Passed</div>
                  <div className="text-xs text-textMuted">
                    Score: {validationReport?.score}/100
                  </div>
                </div>
              </>
            ) : (
              <>
                <AlertTriangle size={20} className="text-warning shrink-0" />
                <div>
                  <div className="text-sm text-warning">Validation Issues Found</div>
                  <div className="text-xs text-textMuted">
                    You can still export, but consider fixing issues first.
                  </div>
                </div>
              </>
            )
          ) : (
            <>
              <AlertTriangle size={20} className="text-textMuted shrink-0" />
              <div>
                <div className="text-sm text-textMuted">Not Validated</div>
                <div className="text-xs text-textMuted/70">
                  Run validation before exporting for best results.
                </div>
              </div>
            </>
          )}
        </div>
      </Panel>

      {/* Format Selection */}
      <div className="space-y-2">
        <span className="text-xs text-textMuted uppercase tracking-wider">Export Format</span>
        <div className="grid gap-2">
          {EXPORT_FORMATS.map((format) => {
            const Icon = format.icon;
            const isActive = selectedFormat === format.id;

            return (
              <button
                key={format.id}
                onClick={() => setSelectedFormat(format.id)}
                className={cn(
                  'flex items-center gap-3 p-3 rounded border transition-all duration-200 text-left',
                  isActive
                    ? 'border-primary bg-primary/10 shadow-glow'
                    : 'border-border bg-panel hover:bg-white/5',
                )}
              >
                <Icon size={20} className={isActive ? 'text-primary' : 'text-textMuted'} />
                <div>
                  <div className={cn('text-sm font-medium', isActive ? 'text-text' : 'text-textMuted')}>
                    {format.label}
                  </div>
                  <div className="text-xs text-textMuted/70">{format.description}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Options */}
      <div className="space-y-3">
        <span className="text-xs text-textMuted uppercase tracking-wider">Options</span>
        <Toggle
          label="Include Metadata"
          description="Zone properties, POI settings, timestamps"
          checked={includeMetadata}
          onChange={setIncludeMetadata}
        />
        <Toggle
          label="Include Biomes"
          description="Biome configurations and materials"
          checked={includeBiomes}
          onChange={setIncludeBiomes}
        />
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm text-text">Scale Factor</span>
            <p className="text-xs text-textMuted mt-0.5">Multiply all positions and dimensions</p>
          </div>
          <select
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="bg-background border border-border rounded px-2 py-1 text-sm text-text"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={10}>10x</option>
            <option value={100}>100x</option>
          </select>
        </div>
      </div>

      {/* Summary */}
      <Panel glass>
        <div className="text-xs text-textMuted space-y-1">
          <div>Zones: {zoneCount}</div>
          <div>POIs: {Object.keys(pois).length}</div>
          <div>Routes: {Object.keys(routes).length}</div>
          <div>Biomes: {Object.keys(biomes).length}</div>
        </div>
      </Panel>

      {/* Pre-export validation gate */}
      {hasCriticalErrors && (
        <Panel glass>
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-danger shrink-0" />
            <div>
              <div className="text-sm text-danger font-medium">Export Blocked</div>
              <div className="text-xs text-textMuted">
                Critical validation errors must be fixed before exporting.
                Go to the Validate step to see details.
              </div>
            </div>
          </div>
        </Panel>
      )}

      {/* Export Button */}
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        onClick={handleExport}
        isLoading={exporting}
        disabled={!canExport}
      >
        {exporting ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            Exporting...
          </>
        ) : (
          <>
            <Download size={16} />
            Export as {EXPORT_FORMATS.find((f) => f.id === selectedFormat)?.label}
          </>
        )}
      </Button>

      {/* Export Result */}
      {exportResult && (
        <Panel glass>
          <div className="flex items-center gap-3">
            <CheckCircle size={20} className="text-success" />
            <div>
              <div className="text-sm text-text">Export Complete</div>
              <div className="text-xs text-textMuted">
                {exportResult.filename} ({(exportResult.size / 1024).toFixed(1)} KB)
              </div>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function generateUnrealExport(levelSpec: any, options: { includeMetadata: boolean; scale: number }) {
  const { scale } = options;
  return {
    FormatVersion: '1.0',
    Engine: 'UnrealEngine',
    LevelName: levelSpec.level.name,
    Actors: [
      ...levelSpec.version.zones.map((zone: any) => ({
        Class: 'LevelZone',
        Name: zone.label.replace(/\s/g, '_'),
        Type: zone.type,
        Transform: {
          Translation: {
            X: zone.position.x * scale,
            Y: zone.position.y * scale,
            Z: 0,
          },
          Rotation: { Pitch: 0, Yaw: zone.rotation ?? 0, Roll: 0 },
          Scale3D: {
            X: zone.dimensions.width * scale,
            Y: zone.dimensions.height * scale,
            Z: 300 * scale,
          },
        },
        Properties: options.includeMetadata ? zone.metadata : {},
      })),
      ...levelSpec.version.pois.map((poi: any) => ({
        Class: 'PointOfInterest',
        Name: poi.label.replace(/\s/g, '_'),
        Type: poi.type,
        Transform: {
          Translation: {
            X: poi.position.x * scale,
            Y: poi.position.y * scale,
            Z: 0,
          },
        },
        Properties: options.includeMetadata ? poi.properties : {},
      })),
    ],
    Routes: levelSpec.version.routes.map((route: any) => ({
      Name: route.label,
      Points: route.points.map((p: any) => ({
        Location: { X: p.position.x * scale, Y: p.position.y * scale, Z: 10 },
        ...(p.controlPoint1 && {
          ArriveTangent: { X: p.controlPoint1.x * scale, Y: p.controlPoint1.y * scale, Z: 0 },
        }),
        ...(p.controlPoint2 && {
          LeaveTangent: { X: p.controlPoint2.x * scale, Y: p.controlPoint2.y * scale, Z: 0 },
        }),
      })),
      SourceZone: route.sourceZoneId,
      TargetZone: route.targetZoneId,
      SourceRoute: route.sourceRouteId ?? null,
      TargetRoute: route.targetRouteId ?? null,
      ...(route.terrainType && { TerrainType: route.terrainType }),
      ...(route.width != null && { Width: route.width * scale }),
      ...(route.color && { Color: route.color }),
      Animated: route.animated ?? false,
    })),
    ExportedAt: new Date().toISOString(),
  };
}

function generateUnityExport(levelSpec: any, options: { includeMetadata: boolean; scale: number }) {
  const { scale } = options;
  return {
    formatVersion: '1.0',
    engine: 'Unity',
    sceneName: levelSpec.level.name,
    gameObjects: [
      ...levelSpec.version.zones.map((zone: any) => ({
        name: zone.label,
        tag: 'LevelZone',
        components: [
          {
            type: 'Transform',
            position: { x: zone.position.x * scale, y: 0, z: zone.position.y * scale },
            rotation: { x: 0, y: zone.rotation ?? 0, z: 0 },
            scale: {
              x: zone.dimensions.width * scale,
              y: 3 * scale,
              z: zone.dimensions.height * scale,
            },
          },
          {
            type: 'BoxCollider',
            isTrigger: true,
          },
          {
            type: 'ZoneController',
            zoneType: zone.type,
            ...(options.includeMetadata ? { metadata: zone.metadata } : {}),
          },
        ],
      })),
      ...levelSpec.version.pois.map((poi: any) => ({
        name: poi.label,
        tag: 'POI',
        components: [
          {
            type: 'Transform',
            position: { x: poi.position.x * scale, y: 0, z: poi.position.y * scale },
          },
          {
            type: 'POIController',
            poiType: poi.type,
            ...(options.includeMetadata ? { properties: poi.properties } : {}),
          },
        ],
      })),
    ],
    routes: levelSpec.version.routes.map((route: any) => ({
      name: route.label,
      waypoints: route.points.map((p: any) => ({
        position: { x: p.position.x * scale, y: 0.5, z: p.position.y * scale },
        ...(p.controlPoint1 && {
          controlPoint1: { x: p.controlPoint1.x * scale, y: 0, z: p.controlPoint1.y * scale },
        }),
        ...(p.controlPoint2 && {
          controlPoint2: { x: p.controlPoint2.x * scale, y: 0, z: p.controlPoint2.y * scale },
        }),
      })),
      sourceZone: route.sourceZoneId,
      targetZone: route.targetZoneId,
      sourceRoute: route.sourceRouteId ?? null,
      targetRoute: route.targetRouteId ?? null,
      ...(route.terrainType && { terrainType: route.terrainType }),
      ...(route.width != null && { width: route.width * scale }),
      ...(route.color && { color: route.color }),
      animated: route.animated ?? false,
    })),
    exportedAt: new Date().toISOString(),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */
