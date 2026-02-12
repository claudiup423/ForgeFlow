from __future__ import annotations

from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class ValidationSeverity(str, Enum):
    ERROR = "error"
    WARNING = "warning"
    INFO = "info"


class ValidationCheckName(str, Enum):
    ZONE_CONNECTIVITY = "zone_connectivity"
    ENEMY_DENSITY = "enemy_density"
    BOSS_DIFFICULTY = "boss_difficulty"
    ROUTE_OPTIMIZATION = "route_optimization"
    SPAWN_SAFETY = "spawn_safety"


class ValidationCheck(BaseModel):
    """A single validation check result."""

    name: ValidationCheckName
    passed: bool
    severity: ValidationSeverity
    message: str
    details: Optional[dict[str, Any]] = Field(default_factory=dict)
    affected_ids: list[str] = Field(
        default_factory=list,
        description="IDs of zones/pois/routes affected by this check",
    )


class ValidationReport(BaseModel):
    """Full validation report for a level."""

    valid: bool = Field(
        ..., description="True if no errors found (warnings and info are acceptable)"
    )
    total_checks: int
    passed_checks: int
    failed_checks: int
    warning_checks: int
    checks: list[ValidationCheck]
    summary: str = Field(..., description="Human-readable summary of validation results")
