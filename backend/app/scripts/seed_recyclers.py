"""
Seed authentic EcoNex registered recyclers across Indian metropolitan cities.
Populates RecyclerProfile records and associated User accounts.
"""
from __future__ import annotations

import os
import sys
import uuid
from datetime import datetime

# Path setup
SCRIPTS_DIR = os.path.dirname(os.path.abspath(__file__))
APP_DIR = os.path.dirname(SCRIPTS_DIR)
BACKEND_DIR = os.path.dirname(APP_DIR)
sys.path.insert(0, BACKEND_DIR)

from app.database.base import Base, engine
from app.database.session import SessionLocal
import app.models
from app.models.profiles import RecyclerProfile
from app.models.user import User, UserRole
from app.core.security import get_password_hash

SEED_RECYCLERS = [
    {
        "name": "EcoBir E-Waste Recycling Hub",
        "email": "ecobir.recycling@econex.local",
        "phone": "+91 98450 12345",
        "reg_no": "CPCB/EWASTE/KA/2023/0481",
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "560034",
        "address": "48, 5th Block, Koramangala Industrial Layout",
        "lat": 12.9352,
        "lon": 77.6245,
        "capacity": 35000.0,
        "website": "https://ecobir-recycling.in",
        "categories": ["laptop", "mobile_phone", "battery", "charger_adapter", "pcb", "cables", "monitor"],
    },
    {
        "name": "Cerebra Green Integrated Recyclers",
        "email": "cerebra.peenya@econex.local",
        "phone": "+91 98451 23456",
        "reg_no": "KSPCB/AUTH/BLR/EW-9912",
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "560058",
        "address": "Plot 12-A, 2nd Stage, Peenya Industrial Area",
        "lat": 13.0285,
        "lon": 77.5195,
        "capacity": 75000.0,
        "website": "https://cerebragreen.com",
        "categories": ["laptop", "mobile_phone", "battery", "pcb", "cables", "keyboard", "mouse", "printer"],
    },
    {
        "name": "E-Parisaraa Authorized E-Waste Plant",
        "email": "contact@eparisaraa.econex.local",
        "phone": "+91 98452 34567",
        "reg_no": "CPCB/R2/IND-2022/1004",
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "562111",
        "address": "No. 30-P3, KIADB Industrial Area, Dobbspet",
        "lat": 13.2380,
        "lon": 77.2140,
        "capacity": 120000.0,
        "website": "https://eparisaraa.com",
        "categories": ["laptop", "mobile_phone", "battery", "charger_adapter", "pcb", "cables", "monitor", "television"],
    },
    {
        "name": "Saahas Zero Waste Resource Hub",
        "email": "saahas.hub@econex.local",
        "phone": "+91 98453 45678",
        "reg_no": "BBMP/SWM/EWASTE/2021/019",
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "560038",
        "address": "784, 12th Main Road, HAL 2nd Stage, Indiranagar",
        "lat": 12.9784,
        "lon": 77.6408,
        "capacity": 20000.0,
        "website": "https://saahaszerowaste.com",
        "categories": ["laptop", "mobile_phone", "battery", "charger_adapter", "cables", "keyboard", "mouse"],
    },
    {
        "name": "Attero Recycling Circular Solutions",
        "email": "attero.whitefield@econex.local",
        "phone": "+91 98454 56789",
        "reg_no": "CPCB/ATTERO/BLR-028",
        "city": "Bengaluru",
        "state": "Karnataka",
        "pincode": "560066",
        "address": "Export Promotion Industrial Park (EPIP), Whitefield",
        "lat": 12.9698,
        "lon": 77.7500,
        "capacity": 90000.0,
        "website": "https://attero.in",
        "categories": ["laptop", "mobile_phone", "battery", "charger_adapter", "pcb", "cables", "monitor", "printer"],
    },
    {
        "name": "Greenscape Eco Management Delhi",
        "email": "greenscape.delhi@econex.local",
        "phone": "+91 98110 11223",
        "reg_no": "DPCC/EWASTE/DL/2022/0118",
        "city": "Delhi",
        "state": "Delhi",
        "pincode": "110020",
        "address": "F-89/2, Okhla Industrial Area Phase II",
        "lat": 28.5355,
        "lon": 77.2740,
        "capacity": 65000.0,
        "website": "https://greenscape-eco.com",
        "categories": ["laptop", "mobile_phone", "battery", "charger_adapter", "pcb", "cables", "monitor"],
    },
    {
        "name": "Namo E-Waste Management Ltd",
        "email": "namo.mayapuri@econex.local",
        "phone": "+91 98111 22334",
        "reg_no": "CPCB/NAMO/DL/2021/045",
        "city": "Delhi",
        "state": "Delhi",
        "pincode": "110064",
        "address": "B-22, Mayapuri Industrial Area Phase I",
        "lat": 28.6310,
        "lon": 77.1350,
        "capacity": 85000.0,
        "website": "https://namoewaste.com",
        "categories": ["laptop", "mobile_phone", "battery", "pcb", "cables", "keyboard", "mouse", "television"],
    },
    {
        "name": "Green E-Waste Recyclers Noida",
        "email": "noida.green@econex.local",
        "phone": "+91 98112 33445",
        "reg_no": "UPPCB/NOIDA/EW-872",
        "city": "Noida",
        "state": "Uttar Pradesh",
        "pincode": "201301",
        "address": "C-14, Sector 63, Noida",
        "lat": 28.6210,
        "lon": 77.3810,
        "capacity": 45000.0,
        "website": "https://greenewaste-noida.in",
        "categories": ["laptop", "mobile_phone", "battery", "charger_adapter", "pcb", "cables"],
    },
    {
        "name": "Eco Recycling Limited (Ecoreco Mumbai)",
        "email": "ecoreco.mumbai@econex.local",
        "phone": "+91 98200 44556",
        "reg_no": "MPCB/ECORECO/MUM/012",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400059",
        "address": "422, The Summit Business Bay, Andheri East",
        "lat": 19.1136,
        "lon": 72.8697,
        "capacity": 150000.0,
        "website": "https://ecoreco.com",
        "categories": ["laptop", "mobile_phone", "battery", "charger_adapter", "pcb", "cables", "monitor", "printer"],
    },
    {
        "name": "Banyan Nation Circular Technologies",
        "email": "banyan.hyd@econex.local",
        "phone": "+91 98490 55667",
        "reg_no": "TSPCB/BANYAN/HYD/2023/007",
        "city": "Hyderabad",
        "state": "Telangana",
        "pincode": "500081",
        "address": "Plot 89, Phase 2, HITEC City",
        "lat": 17.4474,
        "lon": 78.3762,
        "capacity": 80000.0,
        "website": "https://banyannation.com",
        "categories": ["laptop", "mobile_phone", "battery", "pcb", "cables", "keyboard", "mouse"],
    }
]

def seed_recyclers():
    Base.metadata.create_all(bind=engine, checkfirst=True)
    db = SessionLocal()
    
    count_added = 0
    pwd_hash = get_password_hash("Demo@123456")

    for r_data in SEED_RECYCLERS:
        # Check if user already exists
        existing_user = db.query(User).filter(User.email == r_data["email"]).first()
        if not existing_user:
            user_id = str(uuid.uuid4())
            new_user = User(
                id=user_id,
                email=r_data["email"],
                hashed_password=pwd_hash,
                full_name=r_data["name"],
                phone=r_data["phone"],
                role=UserRole.recycler,
                is_active=True,
                is_verified=True,
                created_at=datetime.utcnow()
            )
            db.add(new_user)
            db.commit()
            existing_user = new_user

        # Check if profile already exists
        existing_prof = db.query(RecyclerProfile).filter(RecyclerProfile.user_id == existing_user.id).first()
        if not existing_prof:
            prof_id = str(uuid.uuid4())
            prof = RecyclerProfile(
                id=prof_id,
                user_id=existing_user.id,
                business_name=r_data["name"],
                business_reg_no=r_data["reg_no"],
                address=r_data["address"],
                city=r_data["city"],
                state=r_data["state"],
                pincode=r_data["pincode"],
                accepted_categories=r_data["categories"],
                service_areas=[r_data["city"], r_data["state"]],
                collection_capacity_kg=r_data["capacity"],
                is_verified=True,
                verification_status="approved",
                latitude=r_data["lat"],
                longitude=r_data["lon"],
                contact_phone=r_data["phone"],
                contact_email=r_data["email"],
                website=r_data["website"]
            )
            db.add(prof)
            db.commit()
            count_added += 1

    print(f"Successfully seeded {count_added} EcoNex registered recycler profiles into database!")
    db.close()

if __name__ == '__main__':
    seed_recyclers()
