from __future__ import annotations

import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class ZoneType(str, enum.Enum):
    COMBAT = "combat"
    PUZZLE = "puzzle"
    PLATFORMING = "platforming"
    EXPLORATION = "exploration"
    SAFE = "safe"
    BOSS = "boss"
    TRANSITION = "transition"
    SPAWN = "spawn"
    SECRET = "secret"


class Zone(Base):
    __tablename__ = "zones"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    level_version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("level_versions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type: Mapped[ZoneType] = mapped_column(
        Enum(ZoneType, name="zone_type", create_constraint=True),
        nullable=False,
    )
    label: Mapped[str] = mapped_column(String(255), nullable=False)
    position_x: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    position_y: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    width: Mapped[float] = mapped_column(Float, nullable=False, default=100.0)
    height: Mapped[float] = mapped_column(Float, nullable=False, default=100.0)
    rotation: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    biome_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), nullable=True
    )
    metadata_: Mapped[dict | None] = mapped_column(
        "metadata", JSONB, nullable=True, default=dict
    )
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
        "LevelVersion", back_populates="zones"
    )
