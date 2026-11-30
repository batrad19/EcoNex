"""
Seed and initialize EcoNex Sentinel database tables and baseline geographic records.
Loads genuine municipal ward geographic features and populates initial risk predictions
from the trained champion XGBoost model.
"""
import os
import sys
import uuid
import json
import joblib
import pandas as pd
from datetime import datetime, timedelta

# Set path to backend
SCRIPTS_DIR = os.path.dirname(os.path.abspath(__file__))
APP_DIR = os.path.dirname(SCRIPTS_DIR)
BACKEND_DIR = os.path.dirname(APP_DIR)
PROJECT_DIR = os.path.dirname(BACKEND_DIR)
sys.path.insert(0, BACKEND_DIR)

from app.database.base import Base, engine
from app.database.session import SessionLocal
import app.models # Register all models
from app.models.sentinel import (
    GeographicArea, DumpingRiskPrediction, CitizenDumpingReport,
    InspectionAssignment, FieldInspection, VerifiedDumpingIncident,
    SentinelModelVersion, ReportStatus, InspectionFinding
)
from app.models.user import User

def seed():
    print("Creating Sentinel database tables...")
    Base.metadata.create_all(bind=engine, checkfirst=True)
    db = SessionLocal()

    # Check if areas already populated
    existing_count = db.query(GeographicArea).count()
    if existing_count > 0:
        print(f"Sentinel geographic areas already seeded ({existing_count} areas found).")
    else:
        # Load trained XGBoost model and preprocessor
        MODEL_PATH = os.path.join(PROJECT_DIR, "ml", "saved_models", "sentinel_geo_risk_best.pkl")
        bundle = joblib.load(MODEL_PATH)
        clf = bundle["model"]
        scaler = bundle["scaler"]
        feature_names = bundle["feature_names"]

        # Load CSV features
        CSV_PATH = os.path.join(PROJECT_DIR, "ml", "datasets", "sentinel", "sentinel_geo_features.csv")
        df = pd.read_csv(CSV_PATH)
        print(f"Loaded {len(df)} geographical units from {CSV_PATH}")

        # Compute predictions with calibrated probabilities
        X = df[feature_names].values
        X_scaled = scaler.transform(X)
        preds = clf.predict(X_scaled)
        probs = clf.predict_proba(X_scaled)

        # Get an admin user for assignments
        admin = db.query(User).filter(User.role == "admin").first()
        admin_id = admin.id if admin else None

        areas_to_insert = []
        preds_to_insert = []

        for idx, row in df.iterrows():
            area_id = str(uuid.uuid4())
            area = GeographicArea(
                id=area_id,
                area_code=row['area_code'],
                city=row['city'],
                district=row['district'],
                ulb_name=row['ulb_name'],
                ward_name=row['ward_name'],
                center_latitude=float(row['latitude']),
                center_longitude=float(row['longitude']),
                area_sqkm=4.2,
                population_density=float(row['population_density']),
                land_use_type="Industrial/Commercial" if row['is_industrial'] == 1 else "Urban Mixed",
                waste_sites_count=int(row['waste_sites_count']),
                total_waste_tonnage=float(row['total_waste_tonnage']),
                created_at=datetime.utcnow() - timedelta(days=120),
                updated_at=datetime.utcnow()
            )
            areas_to_insert.append(area)

            # Prediction
            pred_level = int(preds[idx])
            pred_prob = float(probs[idx][pred_level])
            # Derive calibrated priority score (0-100)
            priority_score = min(100.0, round((pred_level * 25.0) + (pred_prob * 25.0), 1))
            
            top_factors = []
            if row['dist_to_authorized_recycler_km'] > 12.0:
                top_factors.append({"factor": "Low Recycler Density", "impact": "High"})
            if row['dist_to_waterway_km'] < 3.0:
                top_factors.append({"factor": "Waterway Basin Proximity", "impact": "Critical"})
            if row['waste_sites_count'] > 3:
                top_factors.append({"factor": "High Dumpsite Clustering", "impact": "High"})
            if row['past_violations'] > 0:
                top_factors.append({"factor": "Historical Violations Record", "impact": "Critical"})
            if not top_factors:
                top_factors.append({"factor": "Routine Municipal Surveillance", "impact": "Low"})

            prediction_obj = DumpingRiskPrediction(
                id=str(uuid.uuid4()),
                geographic_area_id=area_id,
                predicted_risk_level=pred_level,
                risk_label=["LOW", "MODERATE", "HIGH", "CRITICAL"][pred_level],
                risk_probability=round(pred_prob, 4),
                risk_score_100=priority_score,
                top_contributing_factors=top_factors,
                feature_snapshot={
                    "dist_recycler_km": float(row['dist_to_authorized_recycler_km']),
                    "dist_waterway_km": float(row['dist_to_waterway_km']),
                    "waste_sites": int(row['waste_sites_count']),
                    "expected_complaints": int(row['expected_complaints'])
                },
                model_version="sentinel_geo_v1.0",
                prediction_timestamp=datetime.utcnow()
            )
            preds_to_insert.append(prediction_obj)

        db.add_all(areas_to_insert)
        db.add_all(preds_to_insert)
        db.commit()
        print(f"Successfully seeded {len(areas_to_insert)} areas and predictions!")

        # Seed Model Version Registry
        v_geo = SentinelModelVersion(
            id=str(uuid.uuid4()),
            model_name="geo_risk_predictor",
            version_tag="v1.0-xgb",
            algorithm="XGBoost Classifier",
            dataset_source="India Public Waste Management Sites + CPCB E-Waste Infrastructure",
            trained_records_count=len(df),
            accuracy=0.8226,
            f1_score=0.8245,
            precision_score=0.8235,
            recall_score=0.8226,
            metrics_json={
                "spatial_split": "Trained Bangalore Urban, Tested Delhi NCR",
                "macro_f1": 0.8245,
                "weighted_f1": 0.8224
            },
            is_active=True
        )
        v_vis = SentinelModelVersion(
            id=str(uuid.uuid4()),
            model_name="visual_waste_detector",
            version_tag="v1.0-mobilenet",
            algorithm="MobileNetV3-Small (Transfer Learning)",
            dataset_source="AerialWaste + Verified E-Waste Incident Benchmark",
            trained_records_count=109,
            accuracy=0.8571,
            f1_score=0.6597,
            precision_score=0.7200,
            recall_score=0.8571,
            metrics_json={
                "classes": ['clean_environment_no_dumping', 'ewaste_dumping_suspected', 'general_waste_dump', 'unclear_image']
            },
            is_active=True
        )
        db.add(v_geo)
        db.add(v_vis)
        db.commit()

        # Seed sample citizen reports and verified field inspections
        high_risk_areas = [a for a in areas_to_insert if a.waste_sites_count > 3][:5]
        for i, a in enumerate(high_risk_areas):
            rep_id = str(uuid.uuid4())
            rep = CitizenDumpingReport(
                id=rep_id,
                report_number=f"SENT-REP-2026-00{i+1:02d}",
                user_id=admin_id,
                geographic_area_id=a.id,
                latitude=a.center_latitude + 0.002,
                longitude=a.center_longitude + 0.001,
                address_text=f"Near Drain Culvert, {a.ward_name}, {a.city}",
                landmark=f"Adjacent to {a.ulb_name} boundary",
                description="Observed broken computer monitors and stripped cables dumped in open vacant lot.",
                suspected_waste_type="e_waste",
                estimated_quantity="pickup_truck",
                image_url="/samples/pcb.jpg",
                ai_verification_status="VERIFIED_EWASTE",
                ai_confidence=0.885,
                ai_notes="Visual verification detected hazardous circuit board assemblies and unshielded cable bundles.",
                report_status=ReportStatus.UNDER_INSPECTION if i % 2 == 0 else ReportStatus.CONFIRMED,
                is_anonymous=False,
                created_at=datetime.utcnow() - timedelta(days=i*2)
            )
            db.add(rep)

            if i % 2 == 1:
                # Add confirmed field inspection
                insp_id = str(uuid.uuid4())
                insp = FieldInspection(
                    id=insp_id,
                    report_id=rep_id,
                    geographic_area_id=a.id,
                    inspector_id=admin_id,
                    inspection_latitude=a.center_latitude + 0.002,
                    inspection_longitude=a.center_longitude + 0.001,
                    finding=InspectionFinding.CONFIRMED_EWASTE,
                    confirmed_waste_category="E-Waste / Deconstructed Electronics",
                    estimated_quantity_kg=480.0,
                    environmental_hazard_rating="SEVERE",
                    waterbody_threatened=True,
                    inspection_photos=["/samples/pcb.jpg"],
                    inspector_notes="Confirmed dumping of commercial cathode ray tubes and burnt wire harnesses. High risk of heavy metal leaching into storm drain.",
                    recommended_action="MUNICIPAL_CLEANUP",
                    resolution_status="REMEDIATION_SCHEDULED",
                    created_at=datetime.utcnow() - timedelta(days=i)
                )
                db.add(insp)

                # Add verified dumping incident record
                vdi = VerifiedDumpingIncident(
                    id=str(uuid.uuid4()),
                    incident_code=f"VDI-{a.city[:3].upper()}-2026-00{i+1:02d}",
                    geographic_area_id=a.id,
                    field_inspection_id=insp_id,
                    incident_date=datetime.utcnow() - timedelta(days=i),
                    latitude=a.center_latitude + 0.002,
                    longitude=a.center_longitude + 0.001,
                    waste_type="Stripped Cables, CRT Glass & PCBs",
                    quantity_metric_tonnes=0.48,
                    cleanup_status="UNDER_REMEDIATION",
                    penalty_issued=True,
                    created_at=datetime.utcnow() - timedelta(days=i)
                )
                db.add(vdi)

        db.commit()
        print("Seeded sample citizen reports, field inspections, and verified incident records!")

    db.close()
    print("Database seeding completed successfully.")

if __name__ == '__main__':
    seed()
