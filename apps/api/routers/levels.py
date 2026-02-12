from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from database import get_db
from models.level import Level, LevelVersion
from schemas.level import (
    LevelCreate,
    LevelRead,
    LevelUpdate,
    LevelVersionCreate,
    LevelVersionRead,
)

router = APIRouter(prefix="/v1/levels", tags=["levels"])


@router.get("", response_model=list[LevelRead])
async def list_levels(
    project_id: Optional[str] = Query(None, description="Filter by project ID"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
) -> list[LevelRead]:
    """List all levels, optionally filtered by project_id."""
    query = select(Level).order_by(Level.updated_at.desc()).offset(offset).limit(limit)
    if project_id:
        query = query.where(Level.project_id == project_id)

    result = await db.execute(query)
    levels = result.scalars().all()
    return [LevelRead.model_validate(level) for level in levels]


@router.post("", response_model=LevelRead, status_code=status.HTTP_201_CREATED)
async def create_level(
    payload: LevelCreate,
    db: AsyncSession = Depends(get_db),
) -> LevelRead:
    """Create a new level and its initial version."""
    level = Level(
        name=payload.name,
        description=payload.description,
        project_id=payload.project_id,
    )
    db.add(level)
    await db.flush()

    initial_version = LevelVersion(
        level_id=level.id,
        version=1,
        data={"zones": [], "pois": [], "routes": [], "biomes": []},
        grid_columns=payload.grid_columns,
        grid_rows=payload.grid_rows,
    )
    db.add(initial_version)
    await db.flush()

    level.current_version_id = initial_version.id
    return LevelRead.model_validate(level)


@router.get("/{level_id}", response_model=LevelRead)
async def get_level(
    level_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> LevelRead:
    """Get a single level by ID."""
    result = await db.execute(select(Level).where(Level.id == level_id))
    level = result.scalar_one_or_none()
    if not level:
        raise HTTPException(status_code=404, detail=f"Level {level_id} not found")
    return LevelRead.model_validate(level)


@router.patch("/{level_id}", response_model=LevelRead)
async def update_level(
    level_id: uuid.UUID,
    payload: LevelUpdate,
    db: AsyncSession = Depends(get_db),
) -> LevelRead:
    """Update a level's metadata (name, description, project_id)."""
    result = await db.execute(select(Level).where(Level.id == level_id))
    level = result.scalar_one_or_none()
    if not level:
        raise HTTPException(status_code=404, detail=f"Level {level_id} not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(level, field, value)

    level.updated_at = datetime.now(timezone.utc)
    return LevelRead.model_validate(level)


@router.delete("/{level_id}", status_code=status.HTTP_204_NO_CONTENT, response_model=None)
async def delete_level(
    level_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """Delete a level and all its versions (cascade)."""
    result = await db.execute(select(Level).where(Level.id == level_id))
    level = result.scalar_one_or_none()
    if not level:
        raise HTTPException(status_code=404, detail=f"Level {level_id} not found")

    await db.delete(level)


@router.post(
    "/{level_id}/versions",
    response_model=LevelVersionRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_version(
    level_id: uuid.UUID,
    payload: LevelVersionCreate,
    db: AsyncSession = Depends(get_db),
) -> LevelVersionRead:
    """Create a new immutable version snapshot for a level."""
    result = await db.execute(select(Level).where(Level.id == level_id))
    level = result.scalar_one_or_none()
    if not level:
        raise HTTPException(status_code=404, detail=f"Level {level_id} not found")

    max_version_result = await db.execute(
        select(func.coalesce(func.max(LevelVersion.version), 0)).where(
            LevelVersion.level_id == level_id
        )
    )
    current_max = max_version_result.scalar()
    next_version = current_max + 1

    version = LevelVersion(
        level_id=level_id,
        version=next_version,
        data=payload.data,
        grid_columns=payload.grid_columns,
        grid_rows=payload.grid_rows,
    )
    db.add(version)
    await db.flush()

    level.current_version_id = version.id
    level.updated_at = datetime.now(timezone.utc)

    return LevelVersionRead.model_validate(version)


@router.get("/{level_id}/versions", response_model=list[LevelVersionRead])
async def list_versions(
    level_id: uuid.UUID,
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
) -> list[LevelVersionRead]:
    """List all versions for a level, newest first."""
    level_result = await db.execute(select(Level.id).where(Level.id == level_id))
    if not level_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail=f"Level {level_id} not found")

    result = await db.execute(
        select(LevelVersion)
        .where(LevelVersion.level_id == level_id)
        .order_by(LevelVersion.version.desc())
        .offset(offset)
        .limit(limit)
    )
    versions = result.scalars().all()
    return [LevelVersionRead.model_validate(v) for v in versions]


@router.get("/{level_id}/versions/{version_id}", response_model=LevelVersionRead)
async def get_version(
    level_id: uuid.UUID,
    version_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> LevelVersionRead:
    """Get a specific version of a level."""
    result = await db.execute(
        select(LevelVersion).where(
            LevelVersion.id == version_id,
            LevelVersion.level_id == level_id,
        )
    )
    version = result.scalar_one_or_none()
    if not version:
        raise HTTPException(
            status_code=404,
            detail=f"Version {version_id} not found for level {level_id}",
        )
    return LevelVersionRead.model_validate(version)
