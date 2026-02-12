from __future__ import annotations

import math
import uuid
from datetime import datetime, timezone
from typing import Any

from schemas.level import LevelSpec
from schemas.zone import ZoneInSpec
from schemas.poi import POIInSpec
from schemas.route import RouteInSpec
from schemas.suggestion import (
    SuggestionAction,
    SuggestionActionType,
    SuggestionPlan,
    SuggestionPriority,
)

MAX_ENEMIES_PER_ZONE = 5
MIN_COVER_RATIO = 0.3
EXPECTED_ZONE_TYPES = {"spawn", "combat", "boss"}

# Frontend-supported action types (source of truth: packages/schemas/src/types/suggestion.ts)
_SUPPORTED_TYPES = {e.value for e in SuggestionActionType}


def _uid() -> str:
    return str(uuid.uuid4())


def _distance(x1: float, y1: float, x2: float, y2: float) -> float:
    return math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)


def _zone_center(zone: ZoneInSpec) -> tuple[float, float]:
    return zone.position_x + zone.width / 2, zone.position_y + zone.height / 2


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


def _zones_connected_to(zone_id: str, routes: list[RouteInSpec]) -> set[str]:
    connected: set[str] = set()
    for route in routes:
        if route.source_zone_id == zone_id and route.target_zone_id:
            connected.add(route.target_zone_id)
        if route.target_zone_id == zone_id and route.source_zone_id:
            connected.add(route.source_zone_id)
    return connected


class RuleBasedSuggestionEngine:
    """Rule-based suggestion engine that analyzes level specs and produces improvement suggestions."""

    def analyze(self, spec: LevelSpec) -> SuggestionPlan:
        suggestions: list[SuggestionAction] = []

        suggestions.extend(self._check_combat_cover(spec))
        suggestions.extend(self._check_enemy_density(spec))
        suggestions.extend(self._check_route_optimization(spec))
        suggestions.extend(self._check_loot_distribution(spec))
        suggestions.extend(self._check_missing_zone_types(spec))
        suggestions.extend(self._check_boss_preparation(spec))

        # Sort: high first, then medium, then low
        priority_order = {"high": 0, "medium": 1, "low": 2}
        suggestions.sort(key=lambda s: priority_order.get(s.priority.value, 9))

        if not suggestions:
            summary = "Level looks well-designed. No suggestions at this time."
        else:
            high = sum(1 for s in suggestions if s.priority == SuggestionPriority.HIGH)
            medium = sum(1 for s in suggestions if s.priority == SuggestionPriority.MEDIUM)
            low = sum(1 for s in suggestions if s.priority == SuggestionPriority.LOW)

            parts: list[str] = []
            if high:
                parts.append(f"{high} high-priority")
            if medium:
                parts.append(f"{medium} medium-priority")
            if low:
                parts.append(f"{low} low-priority")
            summary = f"Found {len(suggestions)} suggestions: {', '.join(parts)}."

        return SuggestionPlan(
            levelId="current",
            versionId="v1",
            timestamp=datetime.now(timezone.utc).isoformat(),
            actions=suggestions,
            summary=summary,
        )

    # ------------------------------------------------------------------
    # Checks
    # ------------------------------------------------------------------

    def _check_combat_cover(self, spec: LevelSpec) -> list[SuggestionAction]:
        suggestions: list[SuggestionAction] = []
        combat_zones = [z for z in spec.zones if z.type in ("combat", "boss")]

        for zone in combat_zones:
            zone_pois = _pois_in_zone(zone, spec.pois)
            cover_pois = [
                p for p in zone_pois
                if p.properties and p.properties.get("provides_cover", False)
            ]
            enemy_pois = [p for p in zone_pois if p.type == "enemy_spawn"]

            if enemy_pois and not cover_pois:
                cx, cy = _zone_center(zone)
                suggestions.append(
                    SuggestionAction(
                        id=_uid(),
                        type=SuggestionActionType.ADD_COVER,
                        priority=SuggestionPriority.HIGH,
                        description=(
                            f"Zone '{zone.label}' has {len(enemy_pois)} enemy spawn(s) but no cover objects. "
                            f"Players need cover during combat encounters."
                        ),
                        reasoning="Combat zone lacks cover for player safety",
                        payload={
                            "actionType": "add_cover",
                            "position": {"x": cx - zone.width * 0.2, "y": cy},
                            "coverType": "wall",
                            "nearZoneId": zone.id,
                        },
                    )
                )
        return suggestions

    def _check_enemy_density(self, spec: LevelSpec) -> list[SuggestionAction]:
        suggestions: list[SuggestionAction] = []

        for zone in spec.zones:
            zone_pois = _pois_in_zone(zone, spec.pois)
            enemies = [p for p in zone_pois if p.type == "enemy_spawn"]

            if len(enemies) > MAX_ENEMIES_PER_ZONE:
                overflow = len(enemies) - MAX_ENEMIES_PER_ZONE

                # Map what would be 'critical' → 'high' (frontend has no critical level)
                priority = SuggestionPriority.HIGH if overflow >= 2 else SuggestionPriority.MEDIUM

                # Pick the first excess enemy to suggest removing
                poi_to_remove = enemies[MAX_ENEMIES_PER_ZONE]

                suggestions.append(
                    SuggestionAction(
                        id=_uid(),
                        type=SuggestionActionType.REMOVE_ENEMY,
                        priority=priority,
                        description=(
                            f"Zone '{zone.label}' has {len(enemies)} enemies, exceeding the "
                            f"recommended max of {MAX_ENEMIES_PER_ZONE}. Consider removing "
                            f"{overflow} enemy spawn(s) to improve balance."
                        ),
                        reasoning="Enemy density exceeds recommended maximum",
                        payload={
                            "actionType": "remove_enemy",
                            "poiId": poi_to_remove.id,
                            "reason": f"Reduce from {len(enemies)} to {MAX_ENEMIES_PER_ZONE}",
                        },
                    )
                )
        return suggestions

    def _check_route_optimization(self, spec: LevelSpec) -> list[SuggestionAction]:
        suggestions: list[SuggestionAction] = []
        zone_map = {z.id: z for z in spec.zones}

        seen_pairs: set[tuple[str, str]] = set()
        for route in spec.routes:
            if not route.source_zone_id or not route.target_zone_id:
                continue
            pair = tuple(sorted([route.source_zone_id, route.target_zone_id]))
            if pair in seen_pairs:
                src = zone_map.get(route.source_zone_id)
                tgt = zone_map.get(route.target_zone_id)
                src_label = src.label if src else route.source_zone_id
                tgt_label = tgt.label if tgt else route.target_zone_id

                suggestions.append(
                    SuggestionAction(
                        id=_uid(),
                        type=SuggestionActionType.ADJUST_ROUTE,
                        priority=SuggestionPriority.LOW,
                        description=(
                            f"Multiple routes exist between '{src_label}' and '{tgt_label}'. "
                            f"Consider removing duplicate route '{route.label}' to simplify navigation."
                        ),
                        reasoning="Duplicate route between same zones",
                        payload={
                            "actionType": "adjust_route",
                            "routeId": route.id,
                            "newPoints": [
                                {"position": {"x": p.x, "y": p.y}}
                                for p in route.points
                            ],
                        },
                    )
                )
            else:
                seen_pairs.add(pair)

        return suggestions

    def _check_loot_distribution(self, spec: LevelSpec) -> list[SuggestionAction]:
        suggestions: list[SuggestionAction] = []
        loot_types = {"chest", "loot_chest", "collectible", "health_pack", "ammo_cache"}

        zones_with_loot: dict[str, list[POIInSpec]] = {}
        zones_without_loot: list[ZoneInSpec] = []

        for zone in spec.zones:
            zone_pois = _pois_in_zone(zone, spec.pois)
            loot_pois = [p for p in zone_pois if p.type in loot_types]
            if loot_pois:
                zones_with_loot[zone.id] = loot_pois
            else:
                zones_without_loot.append(zone)

        if not zones_with_loot:
            return suggestions

        total_loot = sum(len(v) for v in zones_with_loot.values())

        for zone_id, loot_pois in zones_with_loot.items():
            zone = next((z for z in spec.zones if z.id == zone_id), None)
            if not zone:
                continue
            ratio = len(loot_pois) / total_loot if total_loot else 0

            if ratio > 0.5 and len(zones_with_loot) > 1:
                excess_poi = loot_pois[-1]
                candidate_zone = zones_without_loot[0] if zones_without_loot else None

                if candidate_zone:
                    tcx, tcy = _zone_center(candidate_zone)
                    suggestions.append(
                        SuggestionAction(
                            id=_uid(),
                            type=SuggestionActionType.MOVE_POI,
                            priority=SuggestionPriority.MEDIUM,
                            description=(
                                f"Zone '{zone.label}' contains {len(loot_pois)} of {total_loot} "
                                f"total loot items ({ratio:.0%}). Consider moving some loot to "
                                f"'{candidate_zone.label}' for better distribution."
                            ),
                            reasoning="Loot distribution is heavily skewed toward one zone",
                            payload={
                                "actionType": "move_poi",
                                "poiId": excess_poi.id,
                                "fromPosition": {
                                    "x": excess_poi.position_x,
                                    "y": excess_poi.position_y,
                                },
                                "toPosition": {"x": tcx, "y": tcy},
                            },
                        )
                    )

        return suggestions

    def _check_missing_zone_types(self, spec: LevelSpec) -> list[SuggestionAction]:
        suggestions: list[SuggestionAction] = []
        present_types = {z.type for z in spec.zones}

        if not spec.zones:
            return suggestions

        max_x = max(z.position_x + z.width for z in spec.zones)
        max_y = max(z.position_y + z.height for z in spec.zones)

        for expected in EXPECTED_ZONE_TYPES:
            if expected not in present_types:
                if expected == "spawn":
                    pos_x, pos_y = 0.0, 0.0
                    label = "Player Spawn"
                elif expected == "boss":
                    pos_x, pos_y = max_x + 50, max_y / 2
                    label = "Boss Arena"
                else:
                    pos_x, pos_y = max_x / 2, max_y + 50
                    label = f"{expected.title()} Zone"

                suggestions.append(
                    SuggestionAction(
                        id=_uid(),
                        type=SuggestionActionType.ADD_ZONE,
                        priority=SuggestionPriority.HIGH,
                        description=(
                            f"The level is missing a '{expected}' zone. "
                            f"This zone type is essential for a complete game level."
                        ),
                        reasoning=f"Level requires a {expected} zone",
                        payload={
                            "actionType": "add_zone",
                            "zoneType": expected,
                            "position": {"x": pos_x, "y": pos_y},
                            "dimensions": {
                                "width": 150.0 if expected == "boss" else 100.0,
                                "height": 150.0 if expected == "boss" else 100.0,
                            },
                            "label": label,
                        },
                    )
                )

        return suggestions

    def _check_boss_preparation(self, spec: LevelSpec) -> list[SuggestionAction]:
        suggestions: list[SuggestionAction] = []
        boss_zones = [z for z in spec.zones if z.type == "boss"]

        for boss_zone in boss_zones:
            adjacent_ids = _zones_connected_to(boss_zone.id, spec.routes)
            adjacent_zones = [z for z in spec.zones if z.id in adjacent_ids]

            has_safe_adjacent = any(
                z.type in ("safe", "exploration")
                for z in adjacent_zones
            )

            if not has_safe_adjacent and adjacent_zones:
                nearest = adjacent_zones[0]
                ncx, ncy = _zone_center(nearest)

                suggestions.append(
                    SuggestionAction(
                        id=_uid(),
                        type=SuggestionActionType.ADD_ZONE,
                        priority=SuggestionPriority.MEDIUM,
                        description=(
                            f"Boss zone '{boss_zone.label}' has no adjacent safe/exploration zone. "
                            f"Players typically need a preparation area before boss encounters."
                        ),
                        reasoning="Players need a safe area to prepare before boss fights",
                        payload={
                            "actionType": "add_zone",
                            "zoneType": "safe",
                            "position": {
                                "x": (boss_zone.position_x + ncx) / 2,
                                "y": (boss_zone.position_y + ncy) / 2,
                            },
                            "dimensions": {"width": 80.0, "height": 80.0},
                            "label": "Pre-Boss Safe Room",
                        },
                    )
                )

        return suggestions
