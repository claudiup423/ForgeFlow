from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from schemas.export import ExportFormat, ExportRequest, ExportResult
from services.export_service import ExportService

router = APIRouter(prefix="/v1/level", tags=["export"])

_service = ExportService()


@router.post(
    "/export",
    response_model=ExportResult,
    summary="Export a level to an engine-specific format",
    description=(
        "Exports the provided level specification into a format consumable by "
        "game engines. Supported formats: Unreal Engine JSON, Unity JSON, and "
        "GLB (structural preview)."
    ),
)
async def export_level(request: ExportRequest) -> ExportResult:
    """Export a level spec to the requested engine format."""
    result = _service.export(request)
    return result
