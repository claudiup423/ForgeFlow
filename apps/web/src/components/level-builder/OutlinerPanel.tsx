'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/store';
import { cn } from '@/lib/cn';

// ---------------------------------------------------------------------------
// Entity type icons (simple unicode for now)
// ---------------------------------------------------------------------------

const TYPE_ICONS: Record<string, string> = {
  zone: '\u25A1',    // square
  poi: '\u25C9',     // bullseye
  route: '\u2192',   // arrow right
};

const ZONE_TYPE_COLORS: Record<string, string> = {
  spawn: '#22C55E',
  combat: '#EF4444',
  boss: '#A855F7',
  safe: '#3B82F6',
  puzzle: '#F59E0B',
  exploration: '#06B6D4',
  transition: '#8B5CF6',
  secret: '#EC4899',
  hub: '#14B8A6',
  cutscene: '#F97316',
  tutorial: '#84CC16',
};

// ---------------------------------------------------------------------------
// OutlinerPanel
// ---------------------------------------------------------------------------

export function OutlinerPanel() {
  const zones = useStore((s) => s.zones);
  const pois = useStore((s) => s.pois);
  const routes = useStore((s) => s.routes);
  const selectedIds = useStore((s) => s.selectedIds);
  const select = useStore((s) => s.select);
  const addToSelection = useStore((s) => s.addToSelection);

  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const lowerSearch = search.toLowerCase();

  const zoneList = useMemo(
    () =>
      Object.values(zones)
        .filter((z) => !search || z.label.toLowerCase().includes(lowerSearch) || z.type.toLowerCase().includes(lowerSearch))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [zones, lowerSearch, search],
  );

  const poiList = useMemo(
    () =>
      Object.values(pois)
        .filter((p) => !search || p.label.toLowerCase().includes(lowerSearch) || p.type.toLowerCase().includes(lowerSearch))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [pois, lowerSearch, search],
  );

  const routeList = useMemo(
    () =>
      Object.values(routes)
        .filter((r) => !search || r.label.toLowerCase().includes(lowerSearch))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [routes, lowerSearch, search],
  );

  const toggleGroup = (key: string) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleClick = (id: string, type: 'zone' | 'poi' | 'route', e: React.MouseEvent) => {
    if (e.shiftKey) {
      addToSelection(id);
    } else {
      select(id, type);
    }
  };

  return (
    <div className="flex flex-col" onKeyDown={(e) => e.stopPropagation()}>
      {/* Search */}
      <div className="px-3 py-2">
        <input
          type="text"
          placeholder="Search entities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={cn(
            'w-full rounded border border-border bg-background px-2 py-1',
            'text-xs text-text placeholder:text-textMuted',
            'focus:outline-none focus:ring-1 focus:ring-primary/50',
          )}
        />
      </div>

      {/* Zones group */}
      <GroupHeader
        label={`Zones (${zoneList.length})`}
        collapsed={!!collapsed.zones}
        onToggle={() => toggleGroup('zones')}
      />
      {!collapsed.zones &&
        zoneList.map((zone) => (
          <EntityRow
            key={zone.id}
            icon={TYPE_ICONS.zone}
            iconColor={ZONE_TYPE_COLORS[zone.type] ?? '#6B7280'}
            label={zone.label}
            sublabel={zone.type}
            isSelected={selectedIds.includes(zone.id)}
            onClick={(e) => handleClick(zone.id, 'zone', e)}
          />
        ))}

      {/* POIs group */}
      <GroupHeader
        label={`POIs (${poiList.length})`}
        collapsed={!!collapsed.pois}
        onToggle={() => toggleGroup('pois')}
      />
      {!collapsed.pois &&
        poiList.map((poi) => (
          <EntityRow
            key={poi.id}
            icon={TYPE_ICONS.poi}
            iconColor="#F59E0B"
            label={poi.label}
            sublabel={poi.type.replace('_', ' ')}
            isSelected={selectedIds.includes(poi.id)}
            onClick={(e) => handleClick(poi.id, 'poi', e)}
          />
        ))}

      {/* Routes group */}
      <GroupHeader
        label={`Routes (${routeList.length})`}
        collapsed={!!collapsed.routes}
        onToggle={() => toggleGroup('routes')}
      />
      {!collapsed.routes &&
        routeList.map((route) => (
          <EntityRow
            key={route.id}
            icon={TYPE_ICONS.route}
            iconColor={route.color ?? '#06B6D4'}
            label={route.label}
            sublabel={route.terrainType ?? 'path'}
            isSelected={selectedIds.includes(route.id)}
            onClick={(e) => handleClick(route.id, 'route', e)}
          />
        ))}

      {zoneList.length === 0 && poiList.length === 0 && routeList.length === 0 && (
        <div className="px-3 py-4 text-xs text-textMuted text-center">
          {search ? 'No matches' : 'No entities yet'}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function GroupHeader({
  label,
  collapsed,
  onToggle,
}: {
  label: string;
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className={cn(
        'flex items-center gap-1.5 px-3 py-1.5 w-full text-left',
        'text-[10px] font-semibold uppercase tracking-wider text-textMuted',
        'hover:bg-white/5 transition-colors',
      )}
    >
      <span className="text-[8px]">{collapsed ? '\u25B6' : '\u25BC'}</span>
      {label}
    </button>
  );
}

function EntityRow({
  icon,
  iconColor,
  label,
  sublabel,
  isSelected,
  onClick,
}: {
  icon: string;
  iconColor: string;
  label: string;
  sublabel: string;
  isSelected: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 px-3 py-1 w-full text-left',
        'text-xs transition-colors',
        isSelected
          ? 'bg-primary/20 text-text'
          : 'text-textMuted hover:bg-white/5 hover:text-text',
      )}
    >
      <span style={{ color: iconColor }} className="text-sm leading-none">
        {icon}
      </span>
      <span className="truncate flex-1">{label}</span>
      <span className="text-[10px] text-textMuted opacity-60">{sublabel}</span>
    </button>
  );
}
