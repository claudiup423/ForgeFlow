from __future__ import annotations

from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field

from schemas.level import LevelSpec


class ExportFormat(str, Enum):
    UNREAL_JSON = "unreal_json"
    UNITY_JSON = "unity_json"
    GLB = "glb"


class ExportRequest(BaseModel):
    format: ExportFormat
    level_spec: LevelSpec
    level_name: str = Field("UntitledLevel", max_length=255)
    options: Optional[dict[str, Any]] = Field(
        default_factory=dict,
        description="Format-specific export options",
    )


class ExportResult(BaseModel):
    format: ExportFormat
    filename: str
    content_type: str
    data: Optional[dict[str, Any]] = Field(
        None, description="JSON data for JSON-based exports"
    )
    message: str
    warnings: list[str] = Field(default_factory=list)
