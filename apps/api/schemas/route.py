from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class RoutePoint(BaseModel):
    x: float
    y: float


class RouteCreate(BaseModel):
    label: str = Field(..., min_length=1, max_length=255)
    points: list[RoutePoint] = Field(default_factory=list)
    source_zone_id: Optional[uuid.UUID] = None
    target_zone_id: Optional[uuid.UUID] = None
    color: str = Field("#ffffff", max_length=32)
    animated: bool = False


class RouteUpdate(BaseModel):
    label: Optional[str] = Field(None, min_length=1, max_length=255)
    points: Optional[list[RoutePoint]] = None
    source_zone_id: Optional[uuid.UUID] = None
    target_zone_id: Optional[uuid.UUID] = None
    color: Optional[str] = Field(None, max_length=32)
    animated: Optional[bool] = None


class RouteRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    level_version_id: uuid.UUID
    label: str
    points: list[dict[str, Any]]
    source_zone_id: Optional[uuid.UUID]
    target_zone_id: Optional[uuid.UUID]
    color: str
    animated: bool
    created_at: datetime
    updated_at: datetime


class RouteInSpec(BaseModel):
    """Route representation inside a LevelSpec for validation/suggestions."""

    id: str = Field(..., description="Unique route identifier")
    label: str
    points: list[RoutePoint] = Field(default_factory=list)
    source_zone_id: Optional[str] = None
    target_zone_id: Optional[str] = None
    color: str = "#ffffff"
    animated: bool = False
