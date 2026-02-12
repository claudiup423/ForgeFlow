from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field

from schemas.zone import ZoneInSpec
from schemas.poi import POIInSpec
from schemas.route import RouteInSpec
from schemas.biome import BiomeInSpec


class LevelCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Level name")
    description: Optional[str] = Field(None, description="Level description")
    project_id: Optional[str] = Field(None, max_length=255, description="Parent project ID")
    grid_columns: int = Field(10, ge=1, le=200, description="Grid columns")
    grid_rows: int = Field(10, ge=1, le=200, description="Grid rows")


class LevelUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    project_id: Optional[str] = Field(None, max_length=255)


class LevelRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: Optional[str]
    project_id: Optional[str]
    current_version_id: Optional[uuid.UUID]
    created_at: datetime
    updated_at: datetime


class LevelVersionCreate(BaseModel):
    data: dict[str, Any] = Field(default_factory=dict, description="Full level snapshot (zones, pois, routes, biomes)")
    grid_columns: int = Field(10, ge=1, le=200)
    grid_rows: int = Field(10, ge=1, le=200)


class LevelVersionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    level_id: uuid.UUID
    version: int
    data: dict[str, Any]
    grid_columns: int
    grid_rows: int
    created_at: datetime


class LevelSpec(BaseModel):
    """Complete level specification used for validation and suggestions."""

    grid_columns: int = Field(10, ge=1, le=200)
    grid_rows: int = Field(10, ge=1, le=200)
    zones: list[ZoneInSpec] = Field(default_factory=list)
    pois: list[POIInSpec] = Field(default_factory=list)
    routes: list[RouteInSpec] = Field(default_factory=list)
    biomes: list[BiomeInSpec] = Field(default_factory=list)
