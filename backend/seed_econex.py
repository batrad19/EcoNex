"""Seed EcoNex admin and test records safely without dropping anything."""
import sys
from app.database.base import engine, Base
import app.models  # Discover all models
from sqlalchemy import text

# Ensure all new tables exist
Base.metadata.create_all(bind=engine, checkfirst=True)
print("Tables verified.")

with engine.connect() as conn:
    # 1. Check or add admin@econex.local
    admin = conn.execute(text("SELECT id, hashed_password FROM users WHERE email='admin@kabadiwala.local' OR role='admin'")).fetchone()
    if admin:
        pwd = admin[1]
        exists = conn.execute(text("SELECT id FROM users WHERE email='admin@econex.local'")).fetchone()
        if not exists:
            conn.execute(
                text("INSERT INTO users (id, email, hashed_password, full_name, role, is_active, is_verified, created_at, updated_at) VALUES ('usr-admin-econex', 'admin@econex.local', :pwd, 'EcoNex Admin', 'admin', 1, 1, datetime('now'), datetime('now'))"),
                {"pwd": pwd}
            )
            conn.commit()
            print("Created admin@econex.local")
        else:
            print("admin@econex.local already exists")

    # 2. Check or add recycler@econex.demo
    rec = conn.execute(text("SELECT id, hashed_password FROM users WHERE email='demo_recycler1@kabadiwala.demo' OR role='recycler'")).fetchone()
    if rec:
        pwd = rec[1]
        exists = conn.execute(text("SELECT id FROM users WHERE email='recycler@econex.demo'")).fetchone()
        if not exists:
            conn.execute(
                text("INSERT INTO users (id, email, hashed_password, full_name, role, is_active, is_verified, created_at, updated_at) VALUES ('usr-recycler-econex', 'recycler@econex.demo', :pwd, 'EcoNex Green Recycling', 'recycler', 1, 1, datetime('now'), datetime('now'))"),
                {"pwd": pwd}
            )
            # Create recycler profile if needed
            prof_exists = conn.execute(text("SELECT id FROM recycler_profiles WHERE user_id='usr-recycler-econex'")).fetchone()
            if not prof_exists:
                conn.execute(
                    text("INSERT INTO recycler_profiles (id, user_id, business_name, business_reg_no, address, city, state, is_verified, verification_status) VALUES ('prof-recycler-econex', 'usr-recycler-econex', 'EcoNex Certified Recycling Hub', 'REG-ECX-2026', 'Sector 62, Electronic City', 'Noida', 'Uttar Pradesh', 1, 'approved')")
                )
            conn.commit()
            print("Created recycler@econex.demo")
        else:
            print("recycler@econex.demo already exists")

print("Seeding complete.")
