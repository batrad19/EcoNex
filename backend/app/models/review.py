"""RecyclerReview ORM model for EcoNex trust/review system."""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import Column, Float, ForeignKey, String, Text, DateTime, UniqueConstraint

from app.database.base import Base


class RecyclerReview(Base):
    __tablename__ = "recycler_reviews"

    id = Column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    recycler_id = Column(
        String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reviewer_id = Column(
        String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    transaction_id = Column(String, nullable=True)
    rating = Column(Float, nullable=False)  # 1.0 to 5.0
    review_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("recycler_id", "reviewer_id", name="uq_recycler_reviewer"),
    )
