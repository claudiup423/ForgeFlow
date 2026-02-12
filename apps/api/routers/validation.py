from __future__ import annotations

from fastapi import APIRouter

from schemas.level import LevelSpec
from schemas.validation import ValidationReport
from services.validation_engine import ValidationEngine

router = APIRouter(prefix="/v1/level", tags=["validation"])

_engine = ValidationEngine()


@router.post(
    "/validate",
    response_model=ValidationReport,
    summary="Validate a level specification",
    description=(
        "Runs a comprehensive suite of validation checks against the provided "
        "level specification. Checks include zone connectivity, enemy density, "
        "boss difficulty scaling, route optimization, and spawn safety."
    ),
)
async def validate_level(spec: LevelSpec) -> ValidationReport:
    """Validate a level spec and return a detailed report."""
    return _engine.validate(spec)
