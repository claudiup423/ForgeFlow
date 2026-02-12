from __future__ import annotations

import uuid
from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class BiomeTypeEnum(str, Enum):
    FOREST = "forest"
    DESERT = "desert"
    TUNDRA = "tundra"
    VOLCANIC = "volcanic"
    SWAMP = "swamp"
    URBAN = "urban"
    UNDERWATER = "underwater"
    CAVE = "cave"
    MOUNTAIN = "mountain"
    PLAINS = "plains"


class BiomeConfigCreate(BaseModel):
    type: BiomeTypeEnum
    ground_material: str = Field("default", max_length=255)
    foliage_density: float = Field(0.5, ge=0.0, le=1.0)
    lighting_profile: str = Field("daylight", max_length=255)
    ambient_sound: Optional[str] = Field(None, max_length=255)
    gameplay_modifiers: Optional[dict[str, Any]] = Field(default_factory=dict)


class BiomeConfigUpdate(BaseModel):
    type: Optional[BiomeTypeEnum] = None
    ground_material: Optional[str] = Field(None, max_length=255)
    foliage_density: Optional[float] = Field(None, ge=0.0, le=1.0)
    lighting_profile: Optional[str] = Field(None, max_length=255)
    ambient_sound: Optional[str] = Field(None, max_length=255)
    gameplay_modifiers: Optional[dict[str, Any]] = None


class BiomeConfigRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    level_version_id: uuid.UUID
    type: BiomeTypeEnum
    ground_material: str
    foliage_density: float
    lighting_profile: str
    ambient_sound: Optional[str]
    gameplay_modifiers: Optional[dict[str, Any]]
    created_at: datetime
    updated_at: datetime


class BiomeInSpec(BaseModel):
    """Biome representation inside a LevelSpec for validation/suggestions."""

    id: str = Field(..., description="Unique biome identifier")
    type: str = Field(..., description="Biome type (accepts any frontend biome type)")
    ground_material: str = "default"
    foliage_density: float = Field(0.5, ge=0.0, le=1.0)
    lighting_profile: str = "daylight"
    ambient_sound: Optional[str] = None
    gameplay_modifiers: Optional[dict[str, Any]] = Field(default_factory=dict)
