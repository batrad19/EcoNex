"""Pydantic schemas for QR Tracking endpoints."""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel

from app.models.tracking import TrackingStatus


# ── Request schemas ──────────────────────────────────────────────────────────

class GenerateQRRequest(BaseModel):
    product_id: Optional[str] = None
    category: Optional[str] = None
    item_name: Optional[str] = None
    collection_request_id: Optional[str] = None


class UpdateStatusRequest(BaseModel):
    status: TrackingStatus
    notes: Optional[str] = None


# ── Response schemas ─────────────────────────────────────────────────────────

class TrackingEventOut(BaseModel):
    status: TrackingStatus
    timestamp: datetime
    notes: Optional[str] = None

    model_config = {"from_attributes": True}


class TrackingEventFullOut(BaseModel):
    id: str
    tracking_record_id: str
    status: TrackingStatus
    notes: Optional[str] = None
    actor_id: Optional[str] = None
    timestamp: datetime

    model_config = {"from_attributes": True}


class GenerateQRResponse(BaseModel):
    tracking_id: str
    qr_url: str
    current_status: TrackingStatus

    model_config = {"from_attributes": True}


class PublicTrackingOut(BaseModel):
    tracking_id: str
    category: Optional[str] = None
    item_name: Optional[str] = None
    current_status: TrackingStatus
    created_at: datetime
    events: List[TrackingEventOut] = []

    model_config = {"from_attributes": True}


class TrackingRecordOut(BaseModel):
    id: str
    tracking_id: str
    product_id: Optional[str] = None
    collection_request_id: Optional[str] = None
    collector_id: Optional[str] = None
    recycler_id: Optional[str] = None
    category: Optional[str] = None
    item_name: Optional[str] = None
    current_status: TrackingStatus
    qr_image_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    events: List[TrackingEventFullOut] = []

    model_config = {"from_attributes": True}
