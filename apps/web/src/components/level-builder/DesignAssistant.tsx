'use client';

import { useCallback, useState } from 'react';
import {
  Sparkles,
  ChevronDown,
  ChevronRight,
  Check,
  X,
  AlertTriangle,
  Info,
  CheckCircle,
  Loader2,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useStore, type SuggestionStatus } from '@/store';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';
import type { SuggestionAction, SuggestionPlan, SuggestionPriority } from '@forgeflow/schemas';

// ---------------------------------------------------------------------------
// Priority / status display helpers
// ---------------------------------------------------------------------------

const PRIORITY_CONFIG: Record<SuggestionPriority, { icon: typeof AlertTriangle; color: string; bgColor: string }> = {
  high: { icon: AlertTriangle, color: 'text-danger', bgColor: 'bg-danger/10' },
  medium: { icon: Info, color: 'text-warning', bgColor: 'bg-warning/10' },
  low: { icon: CheckCircle, color: 'text-success', bgColor: 'bg-success/10' },
};

const STATUS_LABELS: Record<SuggestionStatus, string> = {
  pending: 'Pending',
  applied: 'Applied',
  rejected: 'Rejected',
};

// ---------------------------------------------------------------------------
// SuggestionCard
// ---------------------------------------------------------------------------

interface SuggestionCardProps {
  action: SuggestionAction;
  status: SuggestionStatus;
  onApply: (id: string) => void;
  onReject: (id: string) => void;
  onReset: (id: string) => void;
}

function SuggestionCard({ action, status, onApply, onReject, onReset }: SuggestionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const config = PRIORITY_CONFIG[action.priority];
  const PriorityIcon = config.icon;

  const isResolved = status !== 'pending';

  return (
    <div
      className={cn(
        'rounded border transition-colors duration-200',
        status === 'applied' && 'border-success/30 bg-success/5',
        status === 'rejected' && 'border-gray-600/30 bg-gray-800/30 opacity-60',
        status === 'pending' && 'border-border bg-panel/60 hover:bg-panel/80',
      )}
    >
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start gap-2.5 p-3 text-left"
      >
        {/* Priority icon */}
        <div
          className={cn(
            'w-7 h-7 rounded flex items-center justify-center shrink-0 mt-0.5',
            config.bgColor,
          )}
        >
          <PriorityIcon size={14} className={config.color} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-text leading-snug">{action.description}</p>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={cn(
                'text-[10px] font-medium uppercase tracking-wider',
                config.color,
              )}
            >
              {action.priority}
            </span>
            <span className="text-[10px] text-textMuted">{action.type.replace(/_/g, ' ')}</span>
            {isResolved && (
              <span
                className={cn(
                  'text-[10px] font-medium',
                  status === 'applied' ? 'text-success' : 'text-textMuted',
                )}
              >
                {STATUS_LABELS[status]}
              </span>
            )}
          </div>
        </div>

        {/* Expand chevron */}
        <div className="shrink-0 mt-1">
          {expanded ? (
            <ChevronDown size={14} className="text-textMuted" />
          ) : (
            <ChevronRight size={14} className="text-textMuted" />
          )}
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="px-3 pb-3 border-t border-border/50">
          <p className="text-xs text-textMuted mt-2 leading-relaxed">
            {action.reasoning}
          </p>
        </div>
      )}

      {/* Action buttons */}
      {status === 'pending' && (
        <div className="flex items-center gap-1.5 px-3 pb-3">
          <Button
            variant="primary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onApply(action.id);
            }}
            className="flex-1"
          >
            <Check size={12} />
            Apply
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onReject(action.id);
            }}
            className="flex-1"
          >
            <X size={12} />
            Reject
          </Button>
        </div>
      )}

      {/* Reset button for resolved suggestions */}
      {isResolved && (
        <div className="px-3 pb-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onReset(action.id);
            }}
            className="text-[10px] text-textMuted hover:text-text transition-colors flex items-center gap-1"
          >
            <RotateCcw size={10} />
            Reset
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Transform store state → backend LevelSpec format
// ---------------------------------------------------------------------------

function buildLevelSpec(
  zones: Record<string, import('@forgeflow/schemas').Zone>,
  pois: Record<string, import('@forgeflow/schemas').POI>,
  routes: Record<string, import('@forgeflow/schemas').Route>,
) {
  return {
    grid_columns: 20,
    grid_rows: 20,
    zones: Object.values(zones).map((z) => ({
      id: z.id,
      type: z.type,
      label: z.label,
      position_x: z.position.x,
      position_y: z.position.y,
      width: z.dimensions.width,
      height: z.dimensions.height,
      rotation: z.rotation,
      biome_id: z.biomeId ?? null,
      metadata: z.metadata ?? {},
    })),
    pois: Object.values(pois).map((p) => ({
      id: p.id,
      type: p.type,
      label: p.label,
      position_x: p.position.x,
      position_y: p.position.y,
      zone_id: p.zoneId ?? null,
      properties: p.properties ?? {},
    })),
    routes: Object.values(routes).map((r) => ({
      id: r.id,
      label: r.label,
      points: r.points.map((pt) => ({ x: pt.position.x, y: pt.position.y })),
      source_zone_id: r.sourceZoneId ?? null,
      target_zone_id: r.targetZoneId ?? null,
      color: r.color,
      animated: r.animated,
    })),
    biomes: [],
  };
}

// ---------------------------------------------------------------------------
// DesignAssistant
// ---------------------------------------------------------------------------

export function DesignAssistant() {
  const zones = useStore((s) => s.zones);
  const pois = useStore((s) => s.pois);
  const routes = useStore((s) => s.routes);

  const suggestionPlan = useStore((s) => s.suggestionPlan);
  const suggestions = useStore((s) => s.suggestions);
  const isLoading = useStore((s) => s.isLoadingSuggestions);
  const suggestionsError = useStore((s) => s.suggestionsError);

  const setSuggestionPlan = useStore((s) => s.setSuggestionPlan);
  const setIsLoadingSuggestions = useStore((s) => s.setIsLoadingSuggestions);
  const setSuggestionsError = useStore((s) => s.setSuggestionsError);
  const clearSuggestions = useStore((s) => s.clearSuggestions);

  const applySuggestion = useStore((s) => s.applySuggestion);
  const rejectSuggestion = useStore((s) => s.rejectSuggestion);
  const resetSuggestion = useStore((s) => s.resetSuggestion);

  const handleApply = useCallback(
    (id: string) => applySuggestion(id),
    [applySuggestion],
  );

  const handleReject = useCallback(
    (id: string) => rejectSuggestion(id),
    [rejectSuggestion],
  );

  const handleReset = useCallback(
    (id: string) => resetSuggestion(id),
    [resetSuggestion],
  );

  const handleAnalyze = useCallback(async () => {
    setIsLoadingSuggestions(true);
    try {
      const levelSpec = buildLevelSpec(zones, pois, routes);
      const plan = await api.post<SuggestionPlan>('/v1/ai/level/suggest', levelSpec);
      setSuggestionPlan(plan);
    } catch (err) {
      setSuggestionsError(
        err instanceof Error ? err.message : 'Failed to analyze level',
      );
    }
  }, [zones, pois, routes, setSuggestionPlan, setIsLoadingSuggestions, setSuggestionsError]);

  const suggestionEntries = Object.entries(suggestions);
  const hasSuggestions = suggestionEntries.length > 0;

  // Count stats
  const pendingCount = suggestionEntries.filter(([, s]) => s.status === 'pending').length;
  const appliedCount = suggestionEntries.filter(([, s]) => s.status === 'applied').length;

  const hasEntities = Object.keys(zones).length > 0 || Object.keys(pois).length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-primary/15 flex items-center justify-center">
            <Sparkles size={16} className="text-primary" />
          </div>
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-text">Design Assistant</h2>
            <p className="text-[10px] text-textMuted">AI-powered level analysis</p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleAnalyze}
            isLoading={isLoading}
            disabled={!hasEntities || isLoading}
          >
            <RefreshCw size={14} />
            Analyze
          </Button>
        </div>

        {/* Stats bar */}
        {hasSuggestions && (
          <div className="flex items-center gap-3 mt-3">
            <span className="text-[10px] text-textMuted">
              {pendingCount} pending
            </span>
            <span className="text-[10px] text-success">
              {appliedCount} applied
            </span>
            <span className="text-[10px] text-textMuted">
              {suggestionEntries.length} total
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 size={24} className="text-primary animate-spin" />
            <p className="text-sm text-textMuted">Analyzing your level design...</p>
          </div>
        )}

        {/* Error state */}
        {suggestionsError && !isLoading && (
          <div className="rounded border border-danger/30 bg-danger/5 p-3">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle size={14} className="text-danger" />
              <span className="text-sm font-medium text-danger">Analysis Error</span>
            </div>
            <p className="text-xs text-textMuted">{suggestionsError}</p>
            <button
              onClick={clearSuggestions}
              className="mt-2 text-xs text-textMuted hover:text-text transition-colors"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary */}
        {suggestionPlan && !isLoading && (
          <div className="rounded border border-border bg-panel/40 p-3">
            <p className="text-xs text-textMuted leading-relaxed">
              {suggestionPlan.summary}
            </p>
          </div>
        )}

        {/* Suggestion cards */}
        {hasSuggestions &&
          !isLoading &&
          suggestionEntries.map(([id, entry]) => (
            <SuggestionCard
              key={id}
              action={entry.action}
              status={entry.status}
              onApply={handleApply}
              onReject={handleReject}
              onReset={handleReset}
            />
          ))}

        {/* Empty state */}
        {!hasSuggestions && !isLoading && !suggestionsError && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
              <Sparkles size={20} className="text-textMuted" />
            </div>
            <p className="text-sm text-textMuted text-center">No suggestions yet</p>
            <p className="text-xs text-textMuted text-center max-w-[200px]">
              {hasEntities
                ? 'Click "Analyze" above to get AI-powered design feedback.'
                : 'Add zones and POIs to your level, then click "Analyze" for suggestions.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
