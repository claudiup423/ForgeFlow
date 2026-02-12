from __future__ import annotations

from collections import defaultdict
from typing import Any

from schemas.level import LevelSpec
from schemas.poi import POIInSpec, POITypeEnum
from schemas.route import RouteInSpec
from schemas.zone import ZoneInSpec, ZoneTypeEnum
from schemas.validation import (
    ValidationCheck,
    ValidationCheckName,
    ValidationReport,
    ValidationSeverity,
)

MAX_ENEMIES_PER_ZONE = 5
DANGEROUS_ZONE_TYPES = {ZoneTypeEnum.BOSS, ZoneTypeEnum.COMBAT}


def _pois_in_zone(zone: ZoneInSpec, pois: list[POIInSpec]) -> list[POIInSpec]:
    results: list[POIInSpec] = []
    for poi in pois:
        if poi.zone_id == zone.id:
            results.append(poi)
            continue
        if (
            zone.position_x <= poi.position_x <= zone.position_x + zone.width
            and zone.position_y <= poi.position_y <= zone.position_y + zone.height
        ):
            results.append(poi)
    return results


def _build_adjacency(zones: list[ZoneInSpec], routes: list[RouteInSpec]) -> dict[str, set[str]]:
    adj: dict[str, set[str]] = defaultdict(set)
    zone_ids = {z.id for z in zones}

    for route in routes:
        src = route.source_zone_id
        tgt = route.target_zone_id
        if src and tgt and src in zone_ids and tgt in zone_ids:
            adj[src].add(tgt)
            adj[tgt].add(src)

    return adj


def _connected_components(zone_ids: set[str], adjacency: dict[str, set[str]]) -> list[set[str]]:
    visited: set[str] = set()
    components: list[set[str]] = []

    for start_id in zone_ids:
        if start_id in visited:
            continue
        component: set[str] = set()
        stack = [start_id]
        while stack:
            node = stack.pop()
            if node in visited:
                continue
            visited.add(node)
            component.add(node)
            for neighbor in adjacency.get(node, set()):
                if neighbor not in visited and neighbor in zone_ids:
                    stack.append(neighbor)
        components.append(component)

    return components


class ValidationEngine:
    """Validates a level spec against a suite of gameplay design rules."""

    def validate(self, spec: LevelSpec) -> ValidationReport:
        checks: list[ValidationCheck] = []

        checks.append(self._check_zone_connectivity(spec))
        checks.append(self._check_enemy_density(spec))
        checks.append(self._check_boss_difficulty(spec))
        checks.append(self._check_route_optimization(spec))
        checks.append(self._check_spawn_safety(spec))

        errors = [c for c in checks if not c.passed and c.severity == ValidationSeverity.ERROR]
        warnings = [c for c in checks if not c.passed and c.severity == ValidationSeverity.WARNING]
        passed = [c for c in checks if c.passed]

        is_valid = len(errors) == 0

        parts: list[str] = []
        if errors:
            parts.append(f"{len(errors)} error(s)")
        if warnings:
            parts.append(f"{len(warnings)} warning(s)")
        if passed:
            parts.append(f"{len(passed)} passed")

        if is_valid and not warnings:
            summary = "All validation checks passed. Level design looks good."
        elif is_valid:
            summary = f"Level is valid with {len(warnings)} warning(s): {', '.join(parts)}."
        else:
            summary = f"Level has issues: {', '.join(parts)}. Please address errors before exporting."

        return ValidationReport(
            valid=is_valid,
            total_checks=len(checks),
            passed_checks=len(passed),
            failed_checks=len(errors),
            warning_checks=len(warnings),
            checks=checks,
            summary=summary,
        )

    def _check_zone_connectivity(self, spec: LevelSpec) -> ValidationCheck:
        if len(spec.zones) <= 1:
            return ValidationCheck(
                name=ValidationCheckName.ZONE_CONNECTIVITY,
                passed=True,
                severity=ValidationSeverity.INFO,
                message="Only 0-1 zones present; connectivity check trivially passes.",
                details={"zone_count": len(spec.zones)},
                affected_ids=[],
            )

        zone_ids = {z.id for z in spec.zones}
        adjacency = _build_adjacency(spec.zones, spec.routes)
        components = _connected_components(zone_ids, adjacency)

        if len(components) == 1:
            return ValidationCheck(
                name=ValidationCheckName.ZONE_CONNECTIVITY,
                passed=True,
                severity=ValidationSeverity.INFO,
                message=f"All {len(spec.zones)} zones are connected via routes.",
                details={"zone_count": len(spec.zones), "component_count": 1},
                affected_ids=[],
            )

        isolated_zones: list[str] = []
        largest_component = max(components, key=len)
        for comp in components:
            if comp is not largest_component:
                isolated_zones.extend(comp)

        zone_labels = {z.id: z.label for z in spec.zones}
        isolated_labels = [zone_labels.get(zid, zid) for zid in isolated_zones]

        return ValidationCheck(
            name=ValidationCheckName.ZONE_CONNECTIVITY,
            passed=False,
            severity=ValidationSeverity.ERROR,
            message=(
                f"Found {len(components)} disconnected groups. "
                f"Isolated zones: {', '.join(isolated_labels)}. "
                f"All zones must be reachable via routes."
            ),
            details={
                "component_count": len(components),
                "isolated_zone_labels": isolated_labels,
            },
            affected_ids=isolated_zones,
        )

    def _check_enemy_density(self, spec: LevelSpec) -> ValidationCheck:
        violations: list[dict[str, Any]] = []

        for zone in spec.zones:
            zone_pois = _pois_in_zone(zone, spec.pois)
            enemies = [p for p in zone_pois if p.type == POITypeEnum.ENEMY_SPAWN]

            if len(enemies) > MAX_ENEMIES_PER_ZONE:
                violations.append({
                    "zone_id": zone.id,
                    "zone_label": zone.label,
                    "enemy_count": len(enemies),
                    "max_allowed": MAX_ENEMIES_PER_ZONE,
                })

        if not violations:
            return ValidationCheck(
                name=ValidationCheckName.ENEMY_DENSITY,
                passed=True,
                severity=ValidationSeverity.INFO,
                message=f"Enemy density is within acceptable limits across all zones (max {MAX_ENEMIES_PER_ZONE}/zone).",
                details={},
                affected_ids=[],
            )

        affected = [v["zone_id"] for v in violations]
        labels = [f"{v['zone_label']} ({v['enemy_count']})" for v in violations]

        return ValidationCheck(
            name=ValidationCheckName.ENEMY_DENSITY,
            passed=False,
            severity=ValidationSeverity.WARNING,
            message=(
                f"Enemy density too high in {len(violations)} zone(s): {', '.join(labels)}. "
                f"Maximum recommended is {MAX_ENEMIES_PER_ZONE} per zone."
            ),
            details={"violations": violations},
            affected_ids=affected,
        )

    def _check_boss_difficulty(self, spec: LevelSpec) -> ValidationCheck:
        boss_zones = [z for z in spec.zones if z.type == ZoneTypeEnum.BOSS]

        if not boss_zones:
            return ValidationCheck(
                name=ValidationCheckName.BOSS_DIFFICULTY,
                passed=True,
                severity=ValidationSeverity.INFO,
                message="No boss zones present; difficulty scaling check skipped.",
                details={},
                affected_ids=[],
            )

        adjacency = _build_adjacency(spec.zones, spec.routes)
        zone_map = {z.id: z for z in spec.zones}
        issues: list[dict[str, Any]] = []

        for boss in boss_zones:
            boss_pois = _pois_in_zone(boss, spec.pois)
            boss_enemies = [p for p in boss_pois if p.type in (POITypeEnum.ENEMY_SPAWN, POITypeEnum.BOSS_TRIGGER)]

            adjacent_ids = adjacency.get(boss.id, set())
            adjacent_zones = [zone_map[zid] for zid in adjacent_ids if zid in zone_map]

            max_adjacent_enemies = 0
            for adj_zone in adjacent_zones:
                adj_pois = _pois_in_zone(adj_zone, spec.pois)
                adj_enemies = [p for p in adj_pois if p.type == POITypeEnum.ENEMY_SPAWN]
                max_adjacent_enemies = max(max_adjacent_enemies, len(adj_enemies))

            if boss_enemies and max_adjacent_enemies > 0 and len(boss_enemies) <= max_adjacent_enemies:
                issues.append({
                    "boss_zone_id": boss.id,
                    "boss_zone_label": boss.label,
                    "boss_enemy_count": len(boss_enemies),
                    "max_adjacent_enemy_count": max_adjacent_enemies,
                    "issue": "Boss zone should have more enemies than adjacent zones for difficulty scaling",
                })

            has_boss_trigger = any(p.type == POITypeEnum.BOSS_TRIGGER for p in boss_pois)
            if not has_boss_trigger and boss_enemies:
                issues.append({
                    "boss_zone_id": boss.id,
                    "boss_zone_label": boss.label,
                    "issue": "Boss zone has enemies but no boss_trigger POI",
                })

        if not issues:
            return ValidationCheck(
                name=ValidationCheckName.BOSS_DIFFICULTY,
                passed=True,
                severity=ValidationSeverity.INFO,
                message="Boss difficulty scaling looks appropriate.",
                details={"boss_zone_count": len(boss_zones)},
                affected_ids=[],
            )

        affected = list({i["boss_zone_id"] for i in issues})
        return ValidationCheck(
            name=ValidationCheckName.BOSS_DIFFICULTY,
            passed=False,
            severity=ValidationSeverity.WARNING,
            message=(
                f"Boss difficulty issues found in {len(affected)} zone(s). "
                f"Boss zones should have higher difficulty than adjacent zones and include a boss_trigger."
            ),
            details={"issues": issues},
            affected_ids=affected,
        )

    def _check_route_optimization(self, spec: LevelSpec) -> ValidationCheck:
        seen_pairs: dict[tuple[str, str], list[str]] = defaultdict(list)
        redundant_routes: list[str] = []

        for route in spec.routes:
            if not route.source_zone_id or not route.target_zone_id:
                continue
            pair = tuple(sorted([route.source_zone_id, route.target_zone_id]))
            seen_pairs[pair].append(route.id)

        for pair, route_ids in seen_pairs.items():
            if len(route_ids) > 1:
                redundant_routes.extend(route_ids[1:])

        if not redundant_routes:
            return ValidationCheck(
                name=ValidationCheckName.ROUTE_OPTIMIZATION,
                passed=True,
                severity=ValidationSeverity.INFO,
                message="No redundant routes detected.",
                details={"total_routes": len(spec.routes)},
                affected_ids=[],
            )

        return ValidationCheck(
            name=ValidationCheckName.ROUTE_OPTIMIZATION,
            passed=False,
            severity=ValidationSeverity.WARNING,
            message=(
                f"Found {len(redundant_routes)} redundant route(s) connecting the same zone pairs. "
                f"Consider removing duplicates to simplify level navigation."
            ),
            details={
                "redundant_route_ids": redundant_routes,
                "total_routes": len(spec.routes),
            },
            affected_ids=redundant_routes,
        )

    def _check_spawn_safety(self, spec: LevelSpec) -> ValidationCheck:
        spawn_zones = [z for z in spec.zones if z.type == ZoneTypeEnum.SPAWN]

        if not spawn_zones:
            return ValidationCheck(
                name=ValidationCheckName.SPAWN_SAFETY,
                passed=True,
                severity=ValidationSeverity.INFO,
                message="No spawn zones defined; spawn safety check skipped.",
                details={},
                affected_ids=[],
            )

        adjacency = _build_adjacency(spec.zones, spec.routes)
        zone_map = {z.id: z for z in spec.zones}
        unsafe_spawns: list[dict[str, Any]] = []

        for spawn in spawn_zones:
            adjacent_ids = adjacency.get(spawn.id, set())
            dangerous_neighbors: list[str] = []

            for adj_id in adjacent_ids:
                adj_zone = zone_map.get(adj_id)
                if adj_zone and adj_zone.type in DANGEROUS_ZONE_TYPES:
                    dangerous_neighbors.append(adj_zone.label)

            if dangerous_neighbors:
                unsafe_spawns.append({
                    "spawn_zone_id": spawn.id,
                    "spawn_zone_label": spawn.label,
                    "dangerous_neighbors": dangerous_neighbors,
                })

        if not unsafe_spawns:
            return ValidationCheck(
                name=ValidationCheckName.SPAWN_SAFETY,
                passed=True,
                severity=ValidationSeverity.INFO,
                message="All spawn zones are safely separated from combat/boss zones.",
                details={"spawn_count": len(spawn_zones)},
                affected_ids=[],
            )

        affected = [u["spawn_zone_id"] for u in unsafe_spawns]
        neighbor_list = []
        for u in unsafe_spawns:
            neighbor_list.extend(u["dangerous_neighbors"])

        return ValidationCheck(
            name=ValidationCheckName.SPAWN_SAFETY,
            passed=False,
            severity=ValidationSeverity.ERROR,
            message=(
                f"{len(unsafe_spawns)} spawn zone(s) are directly adjacent to combat/boss zones: "
                f"{', '.join(neighbor_list)}. Players should have a safe buffer zone after spawning."
            ),
            details={"unsafe_spawns": unsafe_spawns},
            affected_ids=affected,
        )
