"""Recycler Trust & Verification API router for EcoNex."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.deps import get_current_active_user, get_db
from app.models.profiles import RecyclerProfile
from app.models.review import RecyclerReview
from app.models.social import RecyclerDocument, Review
from app.models.user import User
from app.services.trust_score import calculate_trust_score

router = APIRouter()


class ReviewCreateRequest(BaseModel):
    rating: float = Field(..., ge=1.0, le=5.0, description="Rating from 1 to 5")
    review_text: Optional[str] = Field(None, max_length=1000)
    transaction_id: Optional[str] = None


class VerificationUpdateRequest(BaseModel):
    is_verified: bool
    verification_status: Optional[str] = "approved"  # "approved", "rejected", "pending"


class ReviewOut(BaseModel):
    id: str
    reviewer_name: Optional[str] = "Verified User"
    rating: float
    review_text: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


@router.get("/recyclers/{recycler_id}/trust-score")
def get_recycler_trust_score(
    recycler_id: str,
    db: Session = Depends(get_db),
):
    """Retrieve computed trust score, classification and component breakdown for a recycler."""
    score_data = calculate_trust_score(recycler_id, db)
    return score_data


@router.get("/recyclers/{recycler_id}/reviews")
def get_recycler_reviews(
    recycler_id: str,
    db: Session = Depends(get_db),
):
    """Get all public reviews for a recycler."""
    # Query both RecyclerReview and social.Review
    reviews_list = []

    rr = (
        db.query(RecyclerReview)
        .filter(RecyclerReview.recycler_id == recycler_id)
        .order_by(RecyclerReview.created_at.desc())
        .all()
    )
    for r in rr:
        reviewer = db.query(User).filter(User.id == r.reviewer_id).first()
        reviews_list.append(
            {
                "id": str(r.id),
                "reviewer_name": reviewer.full_name if reviewer else "Anonymous User",
                "rating": r.rating,
                "review_text": r.review_text,
                "created_at": r.created_at,
            }
        )

    sr = (
        db.query(Review)
        .filter(Review.reviewed_user_id == recycler_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    for r in sr:
        reviewer = db.query(User).filter(User.id == r.reviewer_id).first()
        reviews_list.append(
            {
                "id": str(r.id),
                "reviewer_name": reviewer.full_name if reviewer else "Verified User",
                "rating": float(r.rating),
                "review_text": r.comment,
                "created_at": r.created_at,
            }
        )

    return reviews_list


@router.post(
    "/recyclers/{recycler_id}/reviews",
    status_code=status.HTTP_201_CREATED,
)
def create_recycler_review(
    recycler_id: str,
    payload: ReviewCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Submit a verified review for a recycler."""
    if str(current_user.id) == str(recycler_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot submit a review for your own profile",
        )

    # Check for existing review from this reviewer
    existing = (
        db.query(RecyclerReview)
        .filter(
            RecyclerReview.recycler_id == recycler_id,
            RecyclerReview.reviewer_id == current_user.id,
        )
        .first()
    )
    if existing:
        # Update existing review
        existing.rating = payload.rating
        existing.review_text = payload.review_text
        existing.created_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return {
            "message": "Review updated successfully",
            "review": {
                "id": str(existing.id),
                "rating": existing.rating,
                "review_text": existing.review_text,
            },
        }

    review = RecyclerReview(
        id=str(uuid.uuid4()),
        recycler_id=recycler_id,
        reviewer_id=current_user.id,
        transaction_id=payload.transaction_id,
        rating=payload.rating,
        review_text=payload.review_text,
        created_at=datetime.utcnow(),
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    return {
        "message": "Review submitted successfully",
        "review": {
            "id": str(review.id),
            "rating": review.rating,
            "review_text": review.review_text,
        },
    }


@router.put("/admin/recyclers/{recycler_id}/verify")
def update_recycler_verification(
    recycler_id: str,
    payload: VerificationUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Admin endpoint to approve or revoke a recycler's verified credential."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin permissions required to modify verification status",
        )

    profile = (
        db.query(RecyclerProfile)
        .filter(RecyclerProfile.user_id == recycler_id)
        .first()
    )
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recycler profile not found",
        )

    profile.is_verified = payload.is_verified
    profile.verification_status = payload.verification_status or (
        "approved" if payload.is_verified else "rejected"
    )
    db.commit()

    return {
        "message": f"Recycler verification updated to: {profile.verification_status}",
        "is_verified": profile.is_verified,
        "verification_status": profile.verification_status,
    }


@router.get("/admin/documents")
def list_recycler_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Admin endpoint to list submitted verification documents."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin permissions required",
        )

    docs = db.query(RecyclerDocument).order_by(RecyclerDocument.uploaded_at.desc()).all()
    return docs
