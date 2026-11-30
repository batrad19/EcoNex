"""Trust score calculation service for EcoNex recyclers."""

from __future__ import annotations

from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.profiles import RecyclerProfile
from app.models.review import RecyclerReview
from app.models.social import Review
from app.models.transaction import Transaction, TransactionStatus


def calculate_trust_score(recycler_user_id: str, db: Session) -> Dict[str, Any]:
    """
    Calculate a comprehensive, data-driven trust score (0 - 100) for a recycler.

    Components:
    - Certified & Verified: 30 pts
    - Customer Reviews: 25 pts
    - Completed Transactions: 25 pts
    - Pickup Reliability: 15 pts
    - Profile Completeness: 5 pts
    """
    # 1. Verification component (30 pts)
    profile = (
        db.query(RecyclerProfile)
        .filter(RecyclerProfile.user_id == recycler_user_id)
        .first()
    )

    is_verified = False
    if profile:
        is_verified = bool(
            profile.is_verified or profile.verification_status == "approved"
        )
    verification_score = 30.0 if is_verified else 0.0

    # 2. Reviews component (25 pts)
    # Check both RecyclerReview and social.Review models
    reviews_a = (
        db.query(RecyclerReview)
        .filter(RecyclerReview.recycler_id == recycler_user_id)
        .all()
    )
    reviews_b = (
        db.query(Review)
        .filter(Review.reviewed_user_id == recycler_user_id)
        .all()
    )

    all_ratings: List[float] = [float(r.rating) for r in reviews_a]
    try:
        reviews_b = (
            db.query(Review)
            .filter(Review.reviewed_user_id == recycler_user_id)
            .all()
        )
        for rb in reviews_b:
            all_ratings.append(float(rb.rating))
    except Exception:
        pass

    review_count = len(all_ratings)
    avg_rating: Optional[float] = None
    if review_count > 0:
        avg_rating = round(sum(all_ratings) / review_count, 2)

    if review_count >= 2 and avg_rating is not None:
        # Scale 1-5 to 0-25
        review_score = round((avg_rating / 5.0) * 25.0, 1)
    elif review_count == 1 and avg_rating is not None:
        # 1 review gives partial weight
        review_score = round((avg_rating / 5.0) * 15.0, 1)
    else:
        review_score = 0.0

    # 3. Transactions component (25 pts)
    tx_count = 0
    completed_tx = 0
    try:
        all_tx = (
            db.query(Transaction)
            .filter(Transaction.recycler_id == recycler_user_id)
            .all()
        )
        tx_count = len(all_tx)
        completed_tx = sum(
            1 for t in all_tx if getattr(t, "status", None) in ("completed", TransactionStatus.COMPLETED)
        )
        if tx_count >= 5:
            completion_ratio = completed_tx / tx_count
            tx_score = round(min(25.0, completion_ratio * 25.0), 1)
        elif tx_count > 0:
            completion_ratio = completed_tx / tx_count
            tx_score = round(completion_ratio * 15.0 + (tx_count / 5.0) * 10.0, 1)
        else:
            tx_score = 0.0
    except Exception:
        tx_score = 0.0
        tx_count = 0
        completed_tx = 0

    # 4. Pickup Performance (15 pts)
    if tx_count > 0:
        pickup_ratio = completed_tx / max(1, tx_count)
        pickup_score = round(pickup_ratio * 15.0, 1)
    else:
        pickup_score = 0.0

    # 5. Profile Completeness (5 pts)
    if profile:
        profile_fields = [
            profile.business_name,
            profile.business_reg_no,
            profile.address,
            profile.contact_phone,
            profile.contact_email,
            profile.city,
            profile.state,
            profile.collection_capacity_kg,
        ]
        filled = sum(1 for f in profile_fields if f is not None and str(f).strip() != "")
        profile_score = round((filled / len(profile_fields)) * 5.0, 1)
    else:
        profile_score = 0.0

    # Total score calculation
    raw_total = verification_score + review_score + tx_score + pickup_score + profile_score
    total = round(min(100.0, raw_total), 1)

    # Classification
    if review_count < 2 and tx_count < 3 and not is_verified:
        classification = "Insufficient History"
    elif total >= 90.0:
        classification = "Excellent"
    elif total >= 75.0:
        classification = "Highly Reliable"
    elif total >= 60.0:
        classification = "Good"
    elif total >= 40.0:
        classification = "Developing"
    else:
        classification = "Needs Improvement"

    return {
        "score": total,
        "classification": classification,
        "is_verified": is_verified,
        "breakdown": {
            "verification": verification_score,
            "reviews": review_score,
            "transactions": tx_score,
            "pickup": pickup_score,
            "profile": profile_score,
        },
        "review_count": review_count,
        "tx_count": tx_count,
        "completed_tx": completed_tx,
        "avg_rating": avg_rating,
    }
