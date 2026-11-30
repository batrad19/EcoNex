"""QR Tracking ORM models for EcoNex."""

from __future__ import annotations

import uuid
from datetime import datetime

import enum

from sqlalchemy import Column, String, ForeignKey, DateTime, Text
from sqlalchemy import Enum as SAEnum
from sqlalchemy.orm import relationship

from app.database.base import Base


class TrackingStatus(str, enum.Enum):
    REGISTERED = "Item Registered"
    AWAITING_COLLECTION = "Awaiting Collection"
    COLLECTION_ACCEPTED = "Collection Accepted"
    PICKED_UP = "Picked Up"
    RECEIVED_AT_FACILITY = "Received at Recycling Facility"
    UNDER_INSPECTION = "Under Inspection"
    PROCESSING = "Processing"
    COMPLETED = "Processing Completed"


class QRTrackingRecord(Base):
    __tablename__ = "qr_tracking_records"

    id = Column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    tracking_id = Column(
        String, unique=True, index=True, default=lambda: str(uuid.uuid4())
    )
    product_id = Column(
        String, ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    collection_request_id = Column(String, nullable=True)
    collector_id = Column(
        String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    recycler_id = Column(
        String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    category = Column(String, nullable=True)
    item_name = Column(String, nullable=True)
    current_status = Column(
        SAEnum(TrackingStatus, name="trackingstatus"),
        default=TrackingStatus.REGISTERED,
        nullable=False,
    )
    qr_image_path = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    events = relationship(
        "TrackingEvent",
        back_populates="tracking_record",
        cascade="all, delete-orphan",
        lazy="select",
    )


class TrackingEvent(Base):
    __tablename__ = "tracking_events"

    id = Column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    tracking_record_id = Column(
        String,
        ForeignKey("qr_tracking_records.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    status = Column(
        SAEnum(TrackingStatus, name="trackingstatus"),
        nullable=False,
    )
    notes = Column(Text, nullable=True)
    actor_id = Column(
        String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    tracking_record = relationship(
        "QRTrackingRecord", back_populates="events", lazy="select"
    )
