"""
SQLAlchemy ORM models for EcoNex Sentinel.
AI-Powered Illegal E-Waste Dumping Prediction & Hotspot Intelligence Module.
"""
from __future__ import annotations

import uuid
from datetime import datetime
import enum

from sqlalchemy import Column, String, Float, Integer, Boolean, DateTime, Text, JSON, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import relationship

from app.database.base import Base


class ReportStatus(str, enum.Enum):
    SUBMITTED = "SUBMITTED"
    AI_REVIEWED = "AI_REVIEWED"
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    UNDER_INSPECTION = "UNDER_INSPECTION"
    CONFIRMED = "CONFIRMED"
    REJECTED = "REJECTED"
    RESOLVED = "RESOLVED"


class InspectionFinding(str, enum.Enum):
    CONFIRMED_EWASTE = "CONFIRMED_EWASTE_DUMPING"
    GENERAL_WASTE_ONLY = "GENERAL_WASTE_ONLY"
    NO_DUMPING_FOUND = "NO_DUMPING_FOUND"
    INCONCLUSIVE = "INCONCLUSIVE"


class GeographicArea(Base):
    __tablename__ = "sentinel_geographic_areas"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    area_code = Column(String, unique=True, index=True)
    city = Column(String, index=True, default="Bengaluru")
    district = Column(String, index=True)
    ulb_name = Column(String)
    ward_name = Column(String, index=True)
    center_latitude = Column(Float, nullable=False)
    center_longitude = Column(Float, nullable=False)
    boundary_geojson = Column(JSON, nullable=True)
    area_sqkm = Column(Float, default=4.5)
    population_density = Column(Float, default=14500.0)
    land_use_type = Column(String, default="Urban Mixed")
    waste_sites_count = Column(Integer, default=0)
    total_waste_tonnage = Column(Float, default=0.0)
    
    # Relationships
    predictions = relationship("DumpingRiskPrediction", back_populates="area", cascade="all, delete-orphan")
    reports = relationship("CitizenDumpingReport", back_populates="area")
    inspections = relationship("FieldInspection", back_populates="area")
    incidents = relationship("VerifiedDumpingIncident", back_populates="area")

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class DumpingRiskPrediction(Base):
    __tablename__ = "sentinel_risk_predictions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    geographic_area_id = Column(String, ForeignKey("sentinel_geographic_areas.id", ondelete="CASCADE"), index=True)
    predicted_risk_level = Column(Integer, nullable=False) # 0=Low, 1=Moderate, 2=High, 3=Critical
    risk_label = Column(String, nullable=False)            # LOW, MODERATE, HIGH, CRITICAL
    risk_probability = Column(Float, nullable=False)       # 0.0 to 1.0 calibrated
    risk_score_100 = Column(Float, nullable=False)         # 0 to 100 derived priority
    top_contributing_factors = Column(JSON, default=list)
    feature_snapshot = Column(JSON, default=dict)
    model_version = Column(String, default="sentinel_geo_v1.0")
    prediction_timestamp = Column(DateTime, default=datetime.utcnow)

    area = relationship("GeographicArea", back_populates="predictions")


class CitizenDumpingReport(Base):
    __tablename__ = "sentinel_citizen_reports"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    report_number = Column(String, unique=True, index=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    geographic_area_id = Column(String, ForeignKey("sentinel_geographic_areas.id", ondelete="SET NULL"), nullable=True)
    
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    address_text = Column(String, nullable=True)
    landmark = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    suspected_waste_type = Column(String, default="e_waste")
    estimated_quantity = Column(String, default="small_bag")
    image_url = Column(String, nullable=True)
    
    # AI Vision Verification Result
    ai_verification_status = Column(String, default="PENDING")
    ai_confidence = Column(Float, nullable=True)
    ai_notes = Column(Text, nullable=True)
    ai_prediction_details = Column(JSON, nullable=True)
    
    report_status = Column(SAEnum(ReportStatus, name="sentinel_report_status"), default=ReportStatus.SUBMITTED, index=True)
    is_anonymous = Column(Boolean, default=False)
    duplicate_of_report_id = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    area = relationship("GeographicArea", back_populates="reports")


class InspectionAssignment(Base):
    __tablename__ = "sentinel_inspection_assignments"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    assignment_code = Column(String, unique=True, index=True)
    report_id = Column(String, ForeignKey("sentinel_citizen_reports.id", ondelete="SET NULL"), nullable=True)
    geographic_area_id = Column(String, ForeignKey("sentinel_geographic_areas.id", ondelete="CASCADE"))
    assigned_inspector_id = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    priority = Column(String, default="HIGH") # CRITICAL, HIGH, MEDIUM, LOW
    scheduled_date = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="ASSIGNED") # ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class FieldInspection(Base):
    __tablename__ = "sentinel_field_inspections"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    assignment_id = Column(String, ForeignKey("sentinel_inspection_assignments.id", ondelete="SET NULL"), nullable=True)
    report_id = Column(String, ForeignKey("sentinel_citizen_reports.id", ondelete="SET NULL"), nullable=True)
    geographic_area_id = Column(String, ForeignKey("sentinel_geographic_areas.id", ondelete="CASCADE"))
    inspector_id = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    inspection_latitude = Column(Float, nullable=False)
    inspection_longitude = Column(Float, nullable=False)
    finding = Column(SAEnum(InspectionFinding, name="sentinel_inspection_finding"), nullable=False)
    confirmed_waste_category = Column(String, nullable=True)
    estimated_quantity_kg = Column(Float, default=0.0)
    environmental_hazard_rating = Column(String, default="MODERATE") # LOW, MODERATE, SEVERE, CRITICAL
    waterbody_threatened = Column(Boolean, default=False)
    inspection_photos = Column(JSON, default=list)
    inspector_notes = Column(Text, nullable=True)
    recommended_action = Column(String, default="MUNICIPAL_CLEANUP")
    resolution_status = Column(String, default="OPEN") # OPEN, REMEDIATION_SCHEDULED, RESOLVED

    created_at = Column(DateTime, default=datetime.utcnow)

    area = relationship("GeographicArea", back_populates="inspections")


class VerifiedDumpingIncident(Base):
    __tablename__ = "sentinel_verified_incidents"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_code = Column(String, unique=True, index=True)
    geographic_area_id = Column(String, ForeignKey("sentinel_geographic_areas.id", ondelete="CASCADE"))
    field_inspection_id = Column(String, ForeignKey("sentinel_field_inspections.id", ondelete="SET NULL"), nullable=True)
    
    incident_date = Column(DateTime, default=datetime.utcnow)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    waste_type = Column(String, default="Electronic Waste")
    quantity_metric_tonnes = Column(Float, default=0.5)
    cleanup_status = Column(String, default="ACTIVE") # ACTIVE, UNDER_REMEDIATION, CLEANED
    penalty_issued = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    area = relationship("GeographicArea", back_populates="incidents")


class SentinelModelVersion(Base):
    __tablename__ = "sentinel_model_versions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    model_name = Column(String, nullable=False) # geo_risk_predictor / visual_waste_detector
    version_tag = Column(String, nullable=False)
    algorithm = Column(String, nullable=False)
    dataset_source = Column(String, nullable=False)
    trained_records_count = Column(Integer, default=0)
    accuracy = Column(Float, default=0.0)
    f1_score = Column(Float, default=0.0)
    precision_score = Column(Float, default=0.0)
    recall_score = Column(Float, default=0.0)
    metrics_json = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
