from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class SuggestionActionType(str, Enum):
    """Must match frontend SUGGESTION_ACTION_TYPES (packages/schemas/src/types/suggestion.ts)."""

    ADD_ZONE = "add_zone"
    MOVE_POI = "move_poi"
    REMOVE_ENEMY = "remove_enemy"
    ADD_COVER = "add_cover"
    ADJUST_ROUTE = "adjust_route"
    ADD_POI = "add_poi"


class SuggestionPriority(str, Enum):
    """Must match frontend SuggestionPriority — no 'critical' level."""

    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class SuggestionAction(BaseModel):
    """A single suggested action — matches frontend SuggestionAction interface."""

    id: str = Field(..., description="Unique suggestion identifier (UUID)")
    type: SuggestionActionType = Field(..., description="Action type")
    priority: SuggestionPriority
    description: str
    reasoning: str = Field(..., description="Why this suggestion was made")
    payload: dict[str, Any] = Field(
        ...,
        description="Action-specific payload with camelCase keys matching frontend typed payloads",
    )


class SuggestionPlan(BaseModel):
    """Complete suggestion plan — matches frontend SuggestionPlan interface."""

    levelId: str = Field(..., description="Level identifier")
    versionId: str = Field(..., description="Version identifier")
    timestamp: str = Field(..., description="ISO 8601 timestamp")
    actions: list[SuggestionAction]
    summary: str = Field(..., description="Human-readable summary")
