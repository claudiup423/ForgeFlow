'use client';

import { useCallback, useMemo } from 'react';
import { cn } from '@/lib/cn';
import { useEditorStore } from '@/store';
import { Panel, Button, Badge } from '@/components/ui';
import { api } from '@/lib/api';
import type { ValidationReport, ValidationCheck as SchemaValidationCheck } from '@forgeflow/schemas';
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  RefreshCw,
  Shield,
  Swords,
  Route,
  Skull,
  Home,
} from 'lucide-react';

const CHECK_ICONS: Record<string, typeof Shield> = {
  zone_connectivity: Route,
  enemy_density: Swords,
  boss_difficulty: Skull,
  route_optimization: Route,
  spawn_safety: Home,
};

const CHECK_LABELS: Record<string, string> = {
  zone_connectivity: 'Zone Connectivity',
  enemy_density: 'Enemy Density',
  boss_difficulty: 'Boss Difficulty Balance',
  route_optimization: 'Route Optimization',
  spawn_safety: 'Spawn Safety',
};

const STATUS_ICON = {
  pass: CheckCircle,
  fail: XCircle,
  warning: AlertTriangle,
};

const STATUS_COLOR = {
  pass: 'text-success',
  fail: 'text-danger',
  warning: 'text-warning',
};

const SEVERITY_BADGE: Record<string, 'success' | 'danger' | 'warning' | 'info'> = {
  error: 'danger',
  warning: 'warning',
  info: 'info',
};

export function ValidationPanel() {
  const zones = useEditorStore((s) => s.zones);
  const pois = useEditorStore((s) => s.pois);
  const routes = useEditorStore((s) => s.routes);
  const biomes = useEditorStore((s) => s.biomes);
  const validationReport = useEditorStore((s) => s.validationReport);
  const validationLoading = useEditorStore((s) => s.validationLoading ?? s.isValidating);
  const setValidationReport = useEditorStore((s) => s.setValidationReport);
  const setValidationLoading = useEditorStore((s) => s.setValidationLoading ?? s.setIsValidating);

  const handleValidate = useCallback(async () => {
    setValidationLoading(true);
    try {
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
          biomes: Object.values(biomes),
          gridSize: { columns: 20, rows: 20 },
          createdAt: new Date().toISOString(),
        },
      };

      const report = await api.post<ValidationReport>('/v1/level/validate', levelSpec);

      setValidationReport(report);
    } catch {
      // Run client-side validation as fallback
      const clientReport = runClientValidation(
        Object.values(zones),
        Object.values(pois),
        Object.values(routes),
      );
      setValidationReport(clientReport);
    } finally {
      setValidationLoading(false);
    }
  }, [zones, pois, routes, biomes, setValidationReport, setValidationLoading]);

  const overallScore = validationReport?.score ?? 0;
  const overallStatus = validationReport?.overallStatus ?? 'pass';

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text flex items-center gap-2">
          <Shield size={16} className="text-primary" />
          Level Validation
        </h3>
        <Button
          variant="primary"
          size="sm"
          onClick={handleValidate}
          isLoading={validationLoading}
        >
          <RefreshCw size={14} />
          Validate
        </Button>
      </div>

      {validationReport && (
        <>
          {/* Score */}
          <Panel glass>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-textMuted">Overall Score</div>
                <div className={cn('text-3xl font-bold', STATUS_COLOR[overallStatus])}>
                  {overallScore}
                </div>
              </div>
              <div
                className={cn(
                  'w-16 h-16 rounded-full flex items-center justify-center border-4',
                  overallStatus === 'pass' && 'border-success bg-success/10',
                  overallStatus === 'warning' && 'border-warning bg-warning/10',
                  overallStatus === 'fail' && 'border-danger bg-danger/10',
                )}
              >
                {(() => {
                  const Icon = STATUS_ICON[overallStatus];
                  return <Icon size={28} className={STATUS_COLOR[overallStatus]} />;
                })()}
              </div>
            </div>
          </Panel>

          {/* Individual checks */}
          <div className="space-y-2">
            {validationReport.checks.map((check, idx) => {
              const CheckIcon = CHECK_ICONS[check.type] ?? Info;
              const StatusIcon = STATUS_ICON[check.status];

              return (
                <Panel key={idx} glass className="!p-3">
                  <div className="flex items-start gap-3">
                    <StatusIcon
                      size={18}
                      className={cn('mt-0.5 shrink-0', STATUS_COLOR[check.status])}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <CheckIcon size={14} className="text-textMuted" />
                        <span className="text-sm font-medium text-text">
                          {CHECK_LABELS[check.type] ?? check.type}
                        </span>
                        <Badge variant={SEVERITY_BADGE[check.severity] ?? 'info'}>
                          {check.severity}
                        </Badge>
                      </div>
                      <p className="text-xs text-textMuted mt-1">{check.message}</p>
                      {check.details && (
                        <p className="text-xs text-textMuted/70 mt-0.5">{check.details}</p>
                      )}
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        </>
      )}

      {!validationReport && !validationLoading && (
        <Panel glass>
          <div className="text-center py-8">
            <Shield size={32} className="mx-auto text-textMuted mb-3" />
            <p className="text-sm text-textMuted">
              Run validation to check your level design.
            </p>
            <p className="text-xs text-textMuted/70 mt-1">
              Checks zone connectivity, enemy density, boss difficulty, route optimization, and spawn safety.
            </p>
          </div>
        </Panel>
      )}
    </div>
  );
}

interface LocalZone {
  id: string;
  type: string;
  label: string;
  position: { x: number; y: number };
  dimensions: { width: number; height: number };
}

interface LocalPOI {
  id: string;
  type: string;
  position: { x: number; y: number };
}

interface LocalRoute {
  id: string;
  sourceZoneId: string | null;
  targetZoneId: string | null;
}

function runClientValidation(
  zones: LocalZone[],
  pois: LocalPOI[],
  routes: LocalRoute[],
): ValidationReport {
  const checks: SchemaValidationCheck[] = [];

  // Check zone connectivity
  const connectedZoneIds = new Set<string>();
  for (const route of routes) {
    if (route.sourceZoneId) connectedZoneIds.add(route.sourceZoneId);
    if (route.targetZoneId) connectedZoneIds.add(route.targetZoneId);
  }
  const disconnectedZones = zones.filter((z) => !connectedZoneIds.has(z.id));
  checks.push({
    type: 'zone_connectivity',
    status: disconnectedZones.length === 0 ? 'pass' : disconnectedZones.length <= 2 ? 'warning' : 'fail',
    severity: disconnectedZones.length > 2 ? 'error' : 'warning',
    message:
      disconnectedZones.length === 0
        ? 'All zones are connected via routes.'
        : `${disconnectedZones.length} zone(s) are not connected.`,
    details: disconnectedZones.map((z) => z.label).join(', '),
    affectedEntityIds: disconnectedZones.map((z) => z.id),
  });

  // Check enemy density
  const enemyPOIs = pois.filter((p) => p.type === 'enemy_spawn');
  const combatZones = zones.filter((z) => z.type === 'combat');
  const enemyDensity = combatZones.length > 0 ? enemyPOIs.length / combatZones.length : 0;
  checks.push({
    type: 'enemy_density',
    status: enemyDensity <= 5 ? 'pass' : enemyDensity <= 8 ? 'warning' : 'fail',
    severity: enemyDensity > 8 ? 'error' : enemyDensity > 5 ? 'warning' : 'info',
    message:
      enemyDensity <= 5
        ? 'Enemy density is balanced.'
        : `Enemy density is ${enemyDensity > 8 ? 'too high' : 'slightly high'} (${enemyDensity.toFixed(1)} per combat zone).`,
    details: `${enemyPOIs.length} enemies across ${combatZones.length} combat zones.`,
    affectedEntityIds: enemyPOIs.map((p) => p.id),
  });

  // Check boss difficulty
  const bossZones = zones.filter((z) => z.type === 'boss');
  const hasSpawn = zones.some((z) => z.type === 'spawn');
  checks.push({
    type: 'boss_difficulty',
    status: bossZones.length <= 2 && hasSpawn ? 'pass' : bossZones.length > 3 ? 'fail' : 'warning',
    severity: bossZones.length > 3 ? 'error' : 'warning',
    message:
      bossZones.length <= 2
        ? 'Boss difficulty is appropriately balanced.'
        : `${bossZones.length} boss zones detected — consider scaling difficulty.`,
    details: `Boss zones: ${bossZones.map((z) => z.label).join(', ') || 'None'}`,
    affectedEntityIds: bossZones.map((z) => z.id),
  });

  // Check route optimization
  const duplicateRoutes = routes.filter(
    (r, i) =>
      routes.findIndex(
        (r2) =>
          r2.sourceZoneId === r.sourceZoneId && r2.targetZoneId === r.targetZoneId,
      ) !== i,
  );
  checks.push({
    type: 'route_optimization',
    status: duplicateRoutes.length === 0 ? 'pass' : 'warning',
    severity: 'warning',
    message:
      duplicateRoutes.length === 0
        ? 'Routes are optimized with no duplicates.'
        : `${duplicateRoutes.length} duplicate route(s) found.`,
    details: '',
    affectedEntityIds: duplicateRoutes.map((r) => r.id),
  });

  // Check spawn safety
  const spawnZones = zones.filter((z) => z.type === 'spawn');
  const dangerZones = zones.filter((z) => z.type === 'combat' || z.type === 'boss');
  const unsafeSpawns = spawnZones.filter((spawn) =>
    dangerZones.some((danger) => {
      const dx = Math.abs(spawn.position.x - danger.position.x);
      const dy = Math.abs(spawn.position.y - danger.position.y);
      return dx < 150 && dy < 150;
    }),
  );
  checks.push({
    type: 'spawn_safety',
    status: unsafeSpawns.length === 0 ? 'pass' : 'fail',
    severity: unsafeSpawns.length > 0 ? 'error' : 'info',
    message:
      unsafeSpawns.length === 0
        ? 'Spawn zones are safely positioned.'
        : `${unsafeSpawns.length} spawn zone(s) are too close to combat/boss zones.`,
    details: unsafeSpawns.map((z) => z.label).join(', '),
    affectedEntityIds: unsafeSpawns.map((z) => z.id),
  });

  const passCount = checks.filter((c) => c.status === 'pass').length;
  const score = Math.round((passCount / checks.length) * 100);
  const hasFailure = checks.some((c) => c.status === 'fail');
  const hasWarning = checks.some((c) => c.status === 'warning');

  return {
    levelId: 'current',
    versionId: 'v1',
    timestamp: new Date().toISOString(),
    overallStatus: hasFailure ? 'fail' : hasWarning ? 'warning' : 'pass',
    checks,
    score,
  };
}
