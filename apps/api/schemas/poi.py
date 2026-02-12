from __future__ import annotations

import uuid
from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class POITypeEnum(str, Enum):
    ENEMY_SPAWN = "enemy_spawn"
    LOOT_CHEST = "loot_chest"
    NPC = "npc"
    CHECKPOINT = "checkpoint"
    TRAP = "trap"
    COLLECTIBLE = "collectible"
    HEALTH_PACK = "health_pack"
    AMMO_CACHE = "ammo_cache"
    INTERACTABLE = "interactable"
    BOSS_TRIGGER = "boss_trigger"
    PORTAL = "portal"
    SAVE_POINT = "save_point"
    WALL = "wall"
    COVER = "cover"


class POICreate(BaseModel):
    type: POITypeEnum
    label: str = Field(..., min_length=1, max_length=255)
    position_x: float = Field(0.0)
    position_y: float = Field(0.0)
    zone_id: Optional[uuid.UUID] = None
    properties: Optional[dict[str, Any]] = Field(default_factory=dict)


class POIUpdate(BaseModel):
    type: Optional[POITypeEnum] = None
    label: Optional[str] = Field(None, min_length=1, max_length=255)
    position_x: Optional[float] = None
    position_y: Optional[float] = None
    zone_id: Optional[uuid.UUID] = None
    properties: Optional[dict[str, Any]] = None


class POIRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    level_version_id: uuid.UUID
    type: POITypeEnum
    label: str
    position_x: float
    position_y: float
    zone_id: Optional[uuid.UUID]
    properties: Optional[dict[str, Any]]
    created_at: datetime
    updated_at: datetime


class POIInSpec(BaseModel):
    """POI representation inside a LevelSpec for validation/suggestions."""

    id: str = Field(..., description="Unique POI identifier")
    type: str = Field(..., description="POI type (accepts any frontend POI type)")
    label: str
    position_x: float = 0.0
    position_y: float = 0.0
    zone_id: Optional[str] = None
    properties: Optional[dict[str, Any]] = Field(default_factory=dict)
