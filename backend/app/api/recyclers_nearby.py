"""
EcoNex — Nearby Recycler Discovery API
Extends the existing recycler router with GPS-based discovery and
OpenStreetMap Overpass API integration.
"""
from __future__ import annotations

import hashlib
import json
import logging
import math
import time
from typing import List, Optional

import requests
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_db
from app.models.profiles import RecyclerProfile
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter()

# ── Haversine distance ───────────────────────────────────────────────────────

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return approximate straight-line distance in km between two coordinates."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


# ── Simple in-memory cache (TTL = 10 minutes) ─────────────────────────────────

_osm_cache: dict[str, tuple[float, list]] = {}
OSM_CACHE_TTL = 600  # seconds


def _cache_key(lat: float, lon: float, radius_km: float) -> str:
    raw = f"{round(lat, 2)}:{round(lon, 2)}:{radius_km}"
    return hashlib.md5(raw.encode()).hexdigest()


# ── Overpass API query ────────────────────────────────────────────────────────

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
OVERPASS_TIMEOUT = 12  # seconds

RECYCLE_TAGS = [
    '["amenity"="recycling"]',
    '["amenity"="waste_disposal"]',
    '["landuse"="landfill"]',
    '["shop"="second_hand"]["reuse"="yes"]',
    '["recycling:batteries"="yes"]',
    '["recycling:electrical_items"="yes"]',
    '["recycling:computers"="yes"]',
    '["recycling:mobile_phones"="yes"]',
]


def fetch_osm_recyclers(lat: float, lon: float, radius_km: float) -> list[dict]:
    """Query Overpass API for recycling-related POIs. Returns normalised dicts."""
    key = _cache_key(lat, lon, radius_km)
    now = time.time()
    if key in _osm_cache:
        ts, data = _osm_cache[key]
        if now - ts < OSM_CACHE_TTL:
            return data

    radius_m = int(radius_km * 1000)
    # Build union query for all relevant tags
    union_parts = "\n  ".join(
        f'node{tag}(around:{radius_m},{lat},{lon});'
        f'\n  way{tag}(around:{radius_m},{lat},{lon});'
        for tag in RECYCLE_TAGS
    )
    query = f"""
[out:json][timeout:{OVERPASS_TIMEOUT}];
(
  {union_parts}
);
out center tags 50;
"""
    try:
        resp = requests.post(
            OVERPASS_URL,
            data={"data": query},
            timeout=OVERPASS_TIMEOUT + 3,
            headers={"User-Agent": "EcoNex/1.0 (ewaste-platform; contact@econex.local)"},
        )
        resp.raise_for_status()
        elements = resp.json().get("elements", [])
    except Exception as exc:
        logger.warning("Overpass API error: %s", exc)
        return []

    seen: set[str] = set()
    results = []
    for el in elements:
        tags = el.get("tags", {})
        # Determine coordinates (nodes have lat/lon; ways have center)
        if el["type"] == "node":
            elat, elon = el.get("lat"), el.get("lon")
        else:
            center = el.get("center", {})
            elat, elon = center.get("lat"), center.get("lon")

        if not elat or not elon:
            continue

        name = (
            tags.get("name")
            or tags.get("operator")
            or tags.get("brand")
            or "Recycling Facility"
        )
        # Dedup by rounded coordinate
        dedup_key = f"{round(elat, 4)}:{round(elon, 4)}"
        if dedup_key in seen:
            continue
        seen.add(dedup_key)

        # Build address string
        addr_parts = filter(None, [
            tags.get("addr:housenumber"),
            tags.get("addr:street"),
            tags.get("addr:suburb"),
            tags.get("addr:city"),
            tags.get("addr:state"),
            tags.get("addr:postcode"),
        ])
        address = ", ".join(addr_parts) or None
        city = tags.get("addr:city") or tags.get("addr:district") or None

        # Determine facility type label
        amenity = tags.get("amenity", "")
        if amenity == "recycling":
            facility_type = "Recycling Drop-off Point"
        elif amenity == "waste_disposal":
            facility_type = "Waste Collection Centre"
        elif tags.get("shop") == "second_hand":
            facility_type = "Reuse & Second-hand Store"
        else:
            facility_type = "Recycling / Waste Facility"

        # Build accepted categories from OSM tags
        cats = []
        mapping = {
            "recycling:batteries": "battery",
            "recycling:electrical_items": "other_ewaste",
            "recycling:computers": "laptop",
            "recycling:mobile_phones": "mobile_phone",
            "recycling:paper": None,
            "recycling:glass": None,
            "recycling:metal": None,
        }
        for osm_tag, cat in mapping.items():
            if tags.get(osm_tag) == "yes" and cat:
                cats.append(cat)

        dist = haversine_km(lat, lon, elat, elon)

        results.append({
            "id": f"osm-{el['type']}-{el['id']}",
            "source": "osm",
            "source_label": "OpenStreetMap",
            "facility_type": facility_type,
            "business_name": name,
            "is_verified": False,
            "econex_verified": False,
            "latitude": elat,
            "longitude": elon,
            "address": address,
            "city": city,
            "state": tags.get("addr:state"),
            "pincode": tags.get("addr:postcode"),
            "contact_phone": tags.get("phone") or tags.get("contact:phone"),
            "contact_email": tags.get("email") or tags.get("contact:email"),
            "website": tags.get("website") or tags.get("contact:website"),
            "accepted_categories": cats,
            "collection_capacity_kg": None,
            "trust_score": None,
            "distance_km": round(dist, 2),
            "opening_hours": tags.get("opening_hours"),
        })

    # Sort by distance
    results.sort(key=lambda x: x["distance_km"])
    _osm_cache[key] = (now, results)
    return results


# ── EcoNex DB recyclers ───────────────────────────────────────────────────────

def get_db_recyclers_nearby(
    lat: float,
    lon: float,
    radius_km: float,
    category: Optional[str],
    db: Session,
) -> list[dict]:
    """Return EcoNex recyclers within radius, with Haversine distance."""
    q = (
        db.query(RecyclerProfile, User)
        .join(User, RecyclerProfile.user_id == User.id)
        .filter(User.is_active == True)  # noqa: E712
        .filter(RecyclerProfile.latitude != None, RecyclerProfile.longitude != None)  # noqa: E711
    )

    results = []
    for r, u in q.all():
        dist = haversine_km(lat, lon, r.latitude, r.longitude)
        if dist > radius_km:
            continue
        cats = r.accepted_categories or []
        if category and category not in cats:
            continue
        results.append({
            "id": r.id,
            "source": "econex",
            "source_label": "EcoNex Registered",
            "facility_type": "EcoNex Registered Recycler",
            "business_name": r.business_name or u.full_name or "EcoNex Recycler",
            "is_verified": r.is_verified,
            "econex_verified": r.is_verified,
            "verification_status": r.verification_status,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "address": r.address,
            "city": r.city,
            "state": r.state,
            "pincode": r.pincode,
            "contact_phone": r.contact_phone,
            "contact_email": r.contact_email,
            "website": r.website,
            "accepted_categories": cats,
            "collection_capacity_kg": r.collection_capacity_kg,
            "trust_score": None,  # fetched separately via /trust-score endpoint
            "distance_km": round(dist, 2),
            "opening_hours": None,
            "user_id": r.user_id,
        })

    results.sort(key=lambda x: x["distance_km"])
    return results


def get_db_recyclers_all(
    search: Optional[str],
    city: Optional[str],
    category: Optional[str],
    verified_only: bool,
    db: Session,
) -> list[dict]:
    """Return all EcoNex recyclers (no location filter)."""
    q = (
        db.query(RecyclerProfile, User)
        .join(User, RecyclerProfile.user_id == User.id)
        .filter(User.is_active == True)  # noqa: E712
    )
    if verified_only:
        q = q.filter(RecyclerProfile.is_verified == True)  # noqa: E712
    if city:
        q = q.filter(RecyclerProfile.city.ilike(f"%{city}%"))
    if search:
        q = q.filter(
            RecyclerProfile.business_name.ilike(f"%{search}%")
            | RecyclerProfile.city.ilike(f"%{search}%")
        )

    results = []
    for r, u in q.all():
        cats = r.accepted_categories or []
        if category and category not in cats:
            continue
        results.append({
            "id": r.id,
            "source": "econex",
            "source_label": "EcoNex Registered",
            "facility_type": "EcoNex Registered Recycler",
            "business_name": r.business_name or u.full_name or "EcoNex Recycler",
            "is_verified": r.is_verified,
            "econex_verified": r.is_verified,
            "verification_status": r.verification_status,
            "latitude": r.latitude,
            "longitude": r.longitude,
            "address": r.address,
            "city": r.city,
            "state": r.state,
            "pincode": r.pincode,
            "contact_phone": r.contact_phone,
            "contact_email": r.contact_email,
            "website": r.website,
            "accepted_categories": cats,
            "collection_capacity_kg": r.collection_capacity_kg,
            "trust_score": None,
            "distance_km": None,
            "opening_hours": None,
            "user_id": r.user_id,
        })
    return results


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/nearby")
def get_nearby_recyclers(
    lat: float = Query(..., ge=-90, le=90, description="User latitude"),
    lon: float = Query(..., ge=-180, le=180, description="User longitude"),
    radius_km: float = Query(25.0, ge=1, le=200, description="Search radius in km"),
    category: Optional[str] = Query(None, description="Filter by e-waste category"),
    source: Optional[str] = Query(None, description="'econex', 'osm' or None for both"),
    sort_by: str = Query("distance", description="'distance' or 'name'"),
    db: Session = Depends(get_db),
):
    """
    Return nearby recycling facilities from EcoNex DB and/or OpenStreetMap.
    Distances are Haversine straight-line approximations.
    """
    combined: list[dict] = []

    # EcoNex database results
    if source in (None, "econex"):
        db_items = get_db_recyclers_nearby(lat, lon, radius_km, category, db)
        combined.extend(db_items)

    # OpenStreetMap Overpass results
    if source in (None, "osm"):
        osm_items = fetch_osm_recyclers(lat, lon, radius_km)
        # Apply category filter client-side (Overpass can't do it precisely)
        if category:
            osm_items = [
                x for x in osm_items
                if not x["accepted_categories"] or category in x["accepted_categories"]
            ]
        # Remove OSM items that are very close to an EcoNex item (dedup by proximity)
        econex_coords = [(x["latitude"], x["longitude"]) for x in combined if x.get("latitude")]
        filtered_osm = []
        for item in osm_items:
            too_close = any(
                haversine_km(item["latitude"], item["longitude"], ec[0], ec[1]) < 0.05
                for ec in econex_coords
            )
            if not too_close:
                filtered_osm.append(item)
        combined.extend(filtered_osm)

    # Sort
    if sort_by == "distance":
        combined.sort(key=lambda x: (x.get("distance_km") or 9999))
    elif sort_by == "name":
        combined.sort(key=lambda x: (x.get("business_name") or "").lower())
    else:
        # Sort verified first, then by distance
        combined.sort(key=lambda x: (not x.get("econex_verified"), x.get("distance_km") or 9999))

    return {
        "user_lat": lat,
        "user_lon": lon,
        "radius_km": radius_km,
        "total": len(combined),
        "econex_count": sum(1 for x in combined if x["source"] == "econex"),
        "osm_count": sum(1 for x in combined if x["source"] == "osm"),
        "items": combined,
    }


@router.get("/search")
def search_recyclers_by_location(
    q: Optional[str] = Query(None, description="Name / city / pincode search"),
    city: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    verified_only: bool = Query(False),
    sort_by: str = Query("name"),
    db: Session = Depends(get_db),
):
    """Search EcoNex recyclers without GPS coordinates."""
    items = get_db_recyclers_all(q, city, category, verified_only, db)
    if sort_by == "name":
        items.sort(key=lambda x: (x.get("business_name") or "").lower())
    return {
        "total": len(items),
        "items": items,
    }


@router.get("/{recycler_id}/location")
def get_recycler_location(recycler_id: str, db: Session = Depends(get_db)):
    """Return a recycler's public location details (no private info)."""
    r = db.get(RecyclerProfile, recycler_id)
    if not r:
        raise HTTPException(status_code=404, detail="Recycler not found.")
    return {
        "id": r.id,
        "business_name": r.business_name,
        "city": r.city,
        "state": r.state,
        "address": r.address,
        "pincode": r.pincode,
        "latitude": r.latitude,
        "longitude": r.longitude,
        "is_verified": r.is_verified,
    }
