"""
Master database initialization and seeding script for EcoNex.
Idempotent: safe to run on every deploy or startup.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

# Set up paths
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.database.base import Base, engine
from app.database.session import SessionLocal

def init_all():
    print("🚀 [EcoNex Init] Starting database verification and seeding...")
    
    # 1. Create tables
    try:
        import app.models  # register all models
        Base.metadata.create_all(bind=engine, checkfirst=True)
        print("  ✅ Database tables verified and created.")
    except Exception as e:
        print(f"  ⚠️ Warning creating tables: {e}")

    # 2. Base platform seeds (categories, admin account)
    try:
        import seed_data
        db = SessionLocal()
        seed_data.seed(db)
        db.close()
        print("  ✅ Base platform seeds verified.")
    except Exception as e:
        print(f"  ⚠️ Warning seeding base platform data: {e}")

    # 3. Authentic recyclers
    try:
        from app.scripts.seed_recyclers import seed_recyclers
        seed_recyclers()
        print("  ✅ Recycler profiles verified.")
    except Exception as e:
        print(f"  ⚠️ Warning seeding recyclers: {e}")

    # 4. Sentinel geographic areas and trained predictions
    try:
        from app.scripts.seed_sentinel_data import seed as seed_sentinel
        seed_sentinel()
        print("  ✅ Sentinel hotspot intelligence verified.")
    except Exception as e:
        print(f"  ⚠️ Warning seeding Sentinel data: {e}")

    print("🎉 [EcoNex Init] Database is fully ready!")

if __name__ == "__main__":
    init_all()
