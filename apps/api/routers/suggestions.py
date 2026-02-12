from __future__ import annotations

import logging

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from schemas.level import LevelSpec
from schemas.suggestion import SuggestionPlan
from services.suggestion_engine import RuleBasedSuggestionEngine
from services.llm_service import LLMSuggestionService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/v1/ai", tags=["suggestions"])

_rule_engine = RuleBasedSuggestionEngine()

try:
    _llm_service: LLMSuggestionService | None = LLMSuggestionService()
except Exception:
    logger.warning("Failed to initialize LLM service — will use rule-based engine only")
    _llm_service = None


@router.post(
    "/level/suggest",
    response_model=SuggestionPlan,
    summary="Generate level improvement suggestions",
    description=(
        "Analyzes the provided level specification using an LLM (Ollama) with "
        "automatic fallback to a rule-based engine when the LLM is unavailable."
    ),
)
async def suggest_improvements(spec: LevelSpec) -> JSONResponse:
    """Analyze a level spec and return improvement suggestions.

    Tries the LLM first; falls back to the rule-based engine on failure.
    Sets X-Suggestion-Source header to indicate which engine was used.
    """
    source = "rules"

    if _llm_service is not None:
        try:
            plan = _llm_service.analyze(spec)
            source = "llm"
        except Exception:
            logger.warning("LLM analysis failed — falling back to rule-based engine", exc_info=True)
            plan = _rule_engine.analyze(spec)
    else:
        plan = _rule_engine.analyze(spec)

    return JSONResponse(
        content=plan.model_dump(),
        headers={"X-Suggestion-Source": source},
    )
