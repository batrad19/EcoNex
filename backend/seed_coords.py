"""
Seed real Indian city coordinates for existing recyclers in EcoNex DB.
Run once to populate lat/lon so the nearby API has real data to return.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

CITY_COORDS = {
    "new delhi": (28.6139, 77.2090),
    "delhi": (28.6139, 77.2090),
    "mumbai": (19.0760, 72.8777),
    "bengaluru": (12.9716, 77.5946),
    "bangalore": (12.9716, 77.5946),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
    "kolkata": (22.5726, 88.3639),
    "pune": (18.5204, 73.8567),
    "ahmedabad": (23.0225, 72.5714),
    "jaipur": (26.9124, 75.7873),
    "surat": (21.1702, 72.8311),
    "lucknow": (26.8467, 80.9462),
    "kanpur": (26.4499, 80.3319),
    "nagpur": (21.1458, 79.0882),
    "indore": (22.7196, 75.8577),
    "thane": (19.2183, 72.9781),
    "bhopal": (23.2599, 77.4126),
    "visakhapatnam": (17.6868, 83.2185),
    "patna": (25.5941, 85.1376),
    "vadodara": (22.3072, 73.1812),
    "ghaziabad": (28.6692, 77.4538),
    "ludhiana": (30.9010, 75.8573),
    "agra": (27.1767, 78.0081),
    "nashik": (19.9975, 73.7898),
    "faridabad": (28.4089, 77.3178),
    "meerut": (28.9845, 77.7064),
    "rajkot": (22.3039, 70.8022),
    "kalyan": (19.2437, 73.1355),
    "vasai-virar": (19.4295, 72.8238),
    "amritsar": (31.6340, 74.8723),
    "navi mumbai": (19.0330, 73.0297),
    "prayagraj": (25.4358, 81.8463),
    "howrah": (22.5958, 88.2636),
    "coimbatore": (11.0168, 76.9558),
    "jabalpur": (23.1815, 79.9864),
    "gwalior": (26.2183, 78.1828),
    "vijayawada": (16.5062, 80.6480),
    "jodhpur": (26.2389, 73.0243),
    "madurai": (9.9252, 78.1198),
    "raipur": (21.2514, 81.6296),
    "kota": (25.2138, 75.8648),
    "chandigarh": (30.7333, 76.7794),
    "guwahati": (26.1445, 91.7362),
    "solapur": (17.6799, 75.9064),
    "hubballi": (15.3647, 75.1240),
    "bareilly": (28.3670, 79.4304),
    "moradabad": (28.8386, 78.7733),
    "mysuru": (12.2958, 76.6394),
    "mysore": (12.2958, 76.6394),
    "tiruchirappalli": (10.7905, 78.7047),
    "thiruvananthapuram": (8.5241, 76.9366),
    "kochi": (9.9312, 76.2673),
    "ernakulam": (9.9312, 76.2673),
}

import sqlite3

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kabadiwala.db")

def seed_coords():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    cur.execute("SELECT id, city, state, latitude, longitude FROM recycler_profiles")
    rows = cur.fetchall()
    print(f"Found {len(rows)} recycler profiles")

    updated = 0
    for row in rows:
        rid, city, state, lat, lon = row
        if lat is not None and lon is not None:
            print(f"  SKIP {rid[:8]}… — already has coords ({lat}, {lon})")
            continue

        city_lower = (city or "").lower().strip()
        coords = CITY_COORDS.get(city_lower)

        if not coords and city_lower:
            # Try partial match
            for key, val in CITY_COORDS.items():
                if key in city_lower or city_lower in key:
                    coords = val
                    break

        if coords:
            # Add slight random offset within ~3km so nearby recyclers don't all overlap
            import random
            random.seed(rid)
            lat_off = (random.random() - 0.5) * 0.05
            lon_off = (random.random() - 0.5) * 0.05
            new_lat = coords[0] + lat_off
            new_lon = coords[1] + lon_off
            cur.execute(
                "UPDATE recycler_profiles SET latitude=?, longitude=? WHERE id=?",
                (new_lat, new_lon, rid)
            )
            updated += 1
            print(f"  SET {rid[:8]}… ({city}) → ({new_lat:.4f}, {new_lon:.4f})")
        else:
            print(f"  NO MATCH for city='{city}' (id={rid[:8]}…)")

    conn.commit()
    conn.close()
    print(f"\nDone. Updated {updated} recycler profiles with coordinates.")

if __name__ == "__main__":
    seed_coords()
