from __future__ import annotations

import uuid
from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class ZoneTypeEnum(str, Enum):
    COMBAT = "combat"
    PUZZLE = "puzzle"
    PLATFORMING = "platforming"
    EXPLORATION = "exploration"
    SAFE = "safe"
    BOSS = "boss"
    TRANSITION = "transition"
    SPAWN = "spawn"
    SECRET = "secret"


class ZoneCreate(BaseModel):
    type: ZoneTypeEnum
    label: str = Field(..., min_length=1, max_length=255)
    position_x: float = Field(0.0)
    position_y: float = Field(0.0)
    width: float = Field(100.0, gt=0)
    height: float = Field(100.0, gt=0)
    rotation: float = Field(0.0, ge=0.0, lt=360.0)
    biome_id: Optional[uuid.UUID] = None
    metadata: Optional[dict[str, Any]] = Field(default_factory=dict)


class ZoneUpdate(BaseModel):
    type: Optional[ZoneTypeEnum] = None
    label: Optional[str] = Field(None, min_length=1, max_length=255)
    position_x: Optional[float] = None
    position_y: Optional[float] = None
    width: Optional[float] = Field(None, gt=0)
    height: Optional[float] = Field(None, gt=0)
    rotation: Optional[float] = Field(None, ge=0.0, lt=360.0)
    biome_id: Optional[uuid.UUID] = None
    metadata: Optional[dict[str, Any]] = None


class ZoneRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    level_version_id: uuid.UUID
    type: ZoneTypeEnum
    label: str
    position_x: float
    position_y: float
    width: float
    height: float
    rotation: float
    biome_id: Optional[uuid.UUID]
    metadata: Optional[dict[str, Any]] = Field(alias="metadata_")
    created_at: datetime
    updated_at: datetime


class ZoneInSpec(BaseModel):
    """Zone representation inside a LevelSpec for validation/suggestions."""

    id: str = Field(..., description="Unique zone identifier")
    type: str = Field(..., description="Zone type (accepts any frontend zone type)")
    label: str
    position_x: float = 0.0
    position_y: float = 0.0
    width: float = 100.0
    height: float = 100.0
    rotation: float = 0.0
    biome_id: Optional[str] = None
    metadata: Optional[dict[str, Any]] = Field(default_factory=dict)
