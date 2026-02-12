from __future__ import annotations

import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Any

from ollama import Client as OllamaClient

from config import get_settings
from schemas.level import LevelSpec
from schemas.suggestion import (
    SuggestionAction,
    SuggestionActionType,
    SuggestionPlan,
    SuggestionPriority,
)

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """\
You are a game level design assistant. Analyze the provided level data and produce \
actionable suggestions to improve the level.

Each suggestion must have:
- type: one of "add_zone", "move_poi", "remove_enemy", "add_cover", "adjust_route", "add_poi"
- priority: one of "high", "medium", "low"
- description: a clear explanation for the designer
- reasoning: why this suggestion matters
- payload: action-specific data (see below)

Payload schemas by type:
- add_zone: { "actionType": "add_zone", "zoneType": string, "position": {"x": number, "y": number}, "dimensions": {"width": number, "height": number}, "label": string }
- move_poi: { "actionType": "move_poi", "poiId": string, "fromPosition": {"x": number, "y": number}, "toPosition": {"x": number, "y": number} }
- remove_enemy: { "actionType": "remove_enemy", "poiId": string, "reason": string }
- add_cover: { "actionType": "add_cover", "position": {"x": number, "y": number}, "coverType": string, "nearZoneId": string }
- adjust_route: { "actionType": "adjust_route", "routeId": string, "newPoints": [{"position": {"x": number, "y": number}}] }
- add_poi: { "actionType": "add_poi", "poiType": string, "position": {"x": number, "y": number}, "zoneId": string or null, "label": string }

Valid zone types: spawn, combat, boss, puzzle, loot, safe, water, volcano, canyon, glacier, swamp
Valid POI types: enemy_spawn, trap, chest, objective, wall, cover

Respond with JSON matching this schema:
{
  "actions": [ { "type": string, "priority": string, "description": string, "reasoning": string, "payload": object } ],
  "summary": "A brief overview of the suggestions"
}

Provide between 1 and 8 suggestions. Focus on gameplay balance, player flow, and combat fairness.
"""

# Map of valid action type strings to the enum
_ACTION_TYPE_MAP = {e.value: e for e in SuggestionActionType}
_PRIORITY_MAP = {e.value: e for e in SuggestionPriority}


def _build_user_prompt(spec: LevelSpec) -> str:
    """Convert a LevelSpec into a human-readable prompt for the LLM."""
    lines = ["Here is the level data:\n"]

    if spec.zones:
        lines.append("Zones:")
        for z in spec.zones:
            lines.append(
                f"  - id={z.id}, type={z.type}, label=\"{z.label}\", "
                f"pos=({z.position_x}, {z.position_y}), size={z.width}x{z.height}"
            )
    else:
        lines.append("Zones: (none)")

    lines.append("")

    if spec.pois:
        lines.append("POIs:")
        for p in spec.pois:
            zone_str = f", zoneId={p.zone_id}" if p.zone_id else ""
            props_str = f", properties={p.properties}" if p.properties else ""
            lines.append(
                f"  - id={p.id}, type={p.type}, label=\"{p.label}\", "
                f"pos=({p.position_x}, {p.position_y}){zone_str}{props_str}"
            )
    else:
        lines.append("POIs: (none)")

    lines.append("")

    if spec.routes:
        lines.append("Routes:")
        for r in spec.routes:
            src = r.source_zone_id or "none"
            tgt = r.target_zone_id or "none"
            lines.append(
                f"  - id={r.id}, label=\"{r.label}\", from={src}, to={tgt}, "
                f"points={len(r.points)}"
            )
    else:
        lines.append("Routes: (none)")

    lines.append("")

    if spec.biomes:
        lines.append("Biomes:")
        for b in spec.biomes:
            lines.append(f"  - id={b.id}, type={b.type}, label=\"{b.label}\"")
    else:
        lines.append("Biomes: (none)")

    lines.append("\nAnalyze this level and suggest improvements.")
    return "\n".join(lines)


def _parse_llm_response(raw: dict[str, Any]) -> SuggestionPlan:
    """Parse the JSON response from the LLM into a SuggestionPlan."""
    actions: list[SuggestionAction] = []

    for item in raw.get("actions", []):
        action_type_str = item.get("type", "")
        if action_type_str not in _ACTION_TYPE_MAP:
            continue

        priority_str = item.get("priority", "medium")
        if priority_str not in _PRIORITY_MAP:
            priority_str = "medium"

        actions.append(
            SuggestionAction(
                id=str(uuid.uuid4()),
                type=_ACTION_TYPE_MAP[action_type_str],
                priority=_PRIORITY_MAP[priority_str],
                description=item.get("description", ""),
                reasoning=item.get("reasoning", ""),
                payload=item.get("payload", {}),
            )
        )

    summary = raw.get("summary", f"LLM generated {len(actions)} suggestion(s).")

    return SuggestionPlan(
        levelId="current",
        versionId="v1",
        timestamp=datetime.now(timezone.utc).isoformat(),
        actions=actions,
        summary=summary,
    )


class LLMSuggestionService:
    """Suggestion service powered by a self-hosted Ollama LLM."""

    def __init__(self) -> None:
        settings = get_settings()
        self._client = OllamaClient(host=settings.OLLAMA_URL)
        self._model = settings.OLLAMA_MODEL

    def analyze(self, spec: LevelSpec) -> SuggestionPlan:
        """Send level data to the LLM and return parsed suggestions."""
        user_prompt = _build_user_prompt(spec)

        response = self._client.chat(
            model=self._model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            format="json",
        )

        content = response.message.content
        parsed = json.loads(content)
        return _parse_llm_response(parsed)
