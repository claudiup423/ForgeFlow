from __future__ import annotations

import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class POIType(str, enum.Enum):
    ENEMY_SPAWN = "enemy_spawn"
    LOOT_CHEST = "loot_chest"
    NPC = "npc"
    CHECKPOINT = "checkpoint"
    TRAP = "trap"
    COLLECTIBLE = "collectible"
    HEALTH_PACK = "health_pack"
    AMMO_CACHE = "ammo_cache"
    INTERACTABLE = "interactable"
    BOSS_TRIGGER = "boss_trigger"
    PORTAL = "portal"
    SAVE_POINT = "save_point"


class POI(Base):
    __tablename__ = "pois"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    level_version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("level_versions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type: Mapped[POIType] = mapped_column(
        Enum(POIType, name="poi_type", create_constraint=True),
        nullable=False,
    )
    label: Mapped[str] = mapped_column(String(255), nullable=False)
    position_x: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    position_y: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    zone_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), nullable=True, index=True
    )
    properties: Mapped[dict | None] = mapped_column(JSONB, nullable=True, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    level_version: Mapped["LevelVersion"] = relationship(
        "LevelVersion", back_populates="pois"
    )
