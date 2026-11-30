"""QR Tracking API router for EcoNex."""

from __future__ import annotations

import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import List, Optional

import qrcode
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_active_user, get_db
from app.models.tracking import QRTrackingRecord, TrackingEvent, TrackingStatus
from app.models.user import User
from app.schemas.tracking import (
    GenerateQRRequest,
    GenerateQRResponse,
    PublicTrackingOut,
    TrackingEventFullOut,
    TrackingRecordOut,
    UpdateStatusRequest,
)

router = APIRouter()


def _ensure_qr_dir() -> Path:
    """Ensure QR image directory exists."""
    qr_dir = Path(settings.UPLOAD_DIR) / "qr"
    qr_dir.mkdir(parents=True, exist_ok=True)
    return qr_dir


def _generate_qr_code_image(tracking_id: str) -> str:
    """Generate QR PNG image encoding tracking_id and return relative path."""
    qr_dir = _ensure_qr_dir()
    file_name = f"{tracking_id}.png"
    file_path = qr_dir / file_name

    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    # The QR payload is the unique tracking identifier
    qr.add_data(f"ECONEX-TRACK:{tracking_id}")
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    img.save(str(file_path))

    return str(file_path)


@router.post("/generate", response_model=GenerateQRResponse, status_code=status.HTTP_201_CREATED)
def generate_qr(
    payload: GenerateQRRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Generate a unique QR tracking code and record for an e-waste item or collection."""
    tracking_id = str(uuid.uuid4())
    img_path = _generate_qr_code_image(tracking_id)

    record = QRTrackingRecord(
        id=str(uuid.uuid4()),
        tracking_id=tracking_id,
        product_id=payload.product_id,
        collection_request_id=payload.collection_request_id,
        collector_id=current_user.id if current_user.role == "collector" else None,
        recycler_id=current_user.id if current_user.role == "recycler" else None,
        category=payload.category,
        item_name=payload.item_name or "E-Waste Item",
        current_status=TrackingStatus.REGISTERED,
        qr_image_path=img_path,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(record)
    db.flush()

    # Initial registration event
    init_event = TrackingEvent(
        id=str(uuid.uuid4()),
        tracking_record_id=record.id,
        status=TrackingStatus.REGISTERED,
        notes=f"Item registered by {current_user.full_name or 'User'}",
        actor_id=current_user.id,
        timestamp=datetime.utcnow(),
    )
    db.add(init_event)
    db.commit()
    db.refresh(record)

    return GenerateQRResponse(
        tracking_id=record.tracking_id,
        qr_url=f"/api/tracking/{record.tracking_id}/qr-image",
        current_status=record.current_status,
    )


@router.get("/public/{tracking_id}", response_model=PublicTrackingOut)
def get_public_tracking(
    tracking_id: str,
    db: Session = Depends(get_db),
):
    """Public tracking lookup by unique tracking identifier — safe for public scanning (no PII)."""
    # Allow looking up by raw tracking_id or prefixed ECONEX-TRACK:...
    clean_id = tracking_id.replace("ECONEX-TRACK:", "").strip()
    record = (
        db.query(QRTrackingRecord)
        .filter(QRTrackingRecord.tracking_id == clean_id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Tracking record not found for ID: {tracking_id}",
        )

    return record


@router.get("/{tracking_id}/qr-image")
def get_qr_image(
    tracking_id: str,
    db: Session = Depends(get_db),
):
    """Retrieve the generated QR code PNG image."""
    clean_id = tracking_id.replace("ECONEX-TRACK:", "").strip()
    record = (
        db.query(QRTrackingRecord)
        .filter(QRTrackingRecord.tracking_id == clean_id)
        .first()
    )

    qr_dir = _ensure_qr_dir()
    file_path = qr_dir / f"{clean_id}.png"

    if not file_path.exists():
        # Regenerate on demand if missing
        _generate_qr_code_image(clean_id)

    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="QR code image could not be loaded",
        )

    return FileResponse(
        str(file_path),
        media_type="image/png",
        filename=f"econex_qr_{clean_id[:8]}.png",
    )


@router.get("/{tracking_id}", response_model=TrackingRecordOut)
def get_tracking_record(
    tracking_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Authenticated endpoint to retrieve complete tracking details and full history."""
    clean_id = tracking_id.replace("ECONEX-TRACK:", "").strip()
    record = (
        db.query(QRTrackingRecord)
        .filter(QRTrackingRecord.tracking_id == clean_id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Tracking record not found for ID: {tracking_id}",
        )
    return record


@router.get("/{tracking_id}/history", response_model=List[TrackingEventFullOut])
def get_tracking_history(
    tracking_id: str,
    db: Session = Depends(get_db),
):
    """Get the full timeline of events for an item."""
    clean_id = tracking_id.replace("ECONEX-TRACK:", "").strip()
    record = (
        db.query(QRTrackingRecord)
        .filter(QRTrackingRecord.tracking_id == clean_id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tracking record not found",
        )

    events = (
        db.query(TrackingEvent)
        .filter(TrackingEvent.tracking_record_id == record.id)
        .order_by(TrackingEvent.timestamp.asc())
        .all()
    )
    return events


@router.put("/{tracking_id}/status", response_model=TrackingRecordOut)
def update_lifecycle_status(
    tracking_id: str,
    payload: UpdateStatusRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Update item lifecycle status and record a timestamped tracking event."""
    clean_id = tracking_id.replace("ECONEX-TRACK:", "").strip()
    record = (
        db.query(QRTrackingRecord)
        .filter(QRTrackingRecord.tracking_id == clean_id)
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tracking record not found",
        )

    record.current_status = payload.status
    record.updated_at = datetime.utcnow()

    event = TrackingEvent(
        id=str(uuid.uuid4()),
        tracking_record_id=record.id,
        status=payload.status,
        notes=payload.notes or f"Status updated to '{payload.status.value}' by {current_user.full_name or current_user.email}",
        actor_id=current_user.id,
        timestamp=datetime.utcnow(),
    )
    db.add(event)
    db.commit()
    db.refresh(record)

    return record
