from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

import redis.asyncio as aioredis
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from database import engine

settings = get_settings()

logger = logging.getLogger("forgeflow")
logging.basicConfig(
    level=logging.DEBUG if not settings.is_production else logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

redis_client: aioredis.Redis | None = None


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    global redis_client

    logger.info("Starting ForgeFlow API (env=%s)", settings.APP_ENV)

    # Initialize Redis
    try:
        redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )
        await redis_client.ping()
        logger.info("Redis connection established")
    except Exception as exc:
        logger.warning("Redis unavailable, continuing without cache: %s", exc)
        redis_client = None

    # Verify DB engine is configured (actual connection happens on first query)
    logger.info("Database engine configured: %s", engine.url.render_as_string(hide_password=True))

    yield

    # Shutdown
    if redis_client:
        await redis_client.close()
        logger.info("Redis connection closed")

    await engine.dispose()
    logger.info("Database engine disposed")


app = FastAPI(
    title="ForgeFlow API",
    version="1.0.0",
    description="Production-grade game level builder API for ForgeFlow",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
async def health_check() -> dict[str, str]:
    """Health check endpoint for load balancers and orchestrators."""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "environment": settings.APP_ENV,
    }


# Import and include routers
from routers.levels import router as levels_router
from routers.suggestions import router as suggestions_router
from routers.validation import router as validation_router
from routers.export import router as export_router

app.include_router(levels_router)
app.include_router(suggestions_router)
app.include_router(validation_router)
app.include_router(export_router)
