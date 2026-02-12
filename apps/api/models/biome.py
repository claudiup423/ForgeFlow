from __future__ import annotations

import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class BiomeType(str, enum.Enum):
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


class BiomeConfig(Base):
    __tablename__ = "biome_configs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    level_version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("level_versions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type: Mapped[BiomeType] = mapped_column(
        Enum(BiomeType, name="biome_type", create_constraint=True),
        nullable=False,
    )
    ground_material: Mapped[str] = mapped_column(String(255), nullable=False, default="default")
    foliage_density: Mapped[float] = mapped_column(Float, nullable=False, default=0.5)
    lighting_profile: Mapped[str] = mapped_column(String(255), nullable=False, default="daylight")
    ambient_sound: Mapped[str | None] = mapped_column(String(255), nullable=True)
    gameplay_modifiers: Mapped[dict | None] = mapped_column(
        JSONB, nullable=True, default=dict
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
        "LevelVersion", back_populates="biome_configs"
    )
