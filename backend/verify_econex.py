"""Automated verification test script for EcoNex features."""
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app, raise_server_exceptions=False)

def test_econex_features():
    print("Testing EcoNex Health...")
    r = client.get("/health")
    assert r.status_code == 200, f"Health check failed: {r.text}"
    print("Health response:", r.json())

    # 1. Login to get token
    print("\n--- Testing Authentication ---")
    login_res = client.post("/api/auth/login", json={"email": "admin@econex.local", "password": "Admin@123456"})
    if login_res.status_code != 200:
        login_res = client.post("/api/auth/login", json={"email": "admin@kabadiwala.local", "password": "Admin@123456"})
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("Logged in successfully as Admin.")

    # 2. Test QR Tracking
    print("\n--- Testing Feature 1: QR Tracking (EcoNex Trace) ---")
    gen_res = client.post(
        "/api/tracking/generate",
        json={"item_name": "Dell Latitude E7470", "category": "Laptop"},
        headers=headers
    )
    assert gen_res.status_code == 201, f"Generate QR failed: {gen_res.text}"
    qr_data = gen_res.json()
    tracking_id = qr_data["tracking_id"]
    print("Generated QR tracking record:", qr_data)

    # Public tracking lookup
    pub_res = client.get(f"/api/tracking/public/{tracking_id}")
    assert pub_res.status_code == 200, f"Public tracking lookup failed: {pub_res.text}"
    pub_data = pub_res.json()
    print("Public tracking data:", pub_data["item_name"], "| Status:", pub_data["current_status"])

    # Update lifecycle status
    upd_res = client.put(
        f"/api/tracking/{tracking_id}/status",
        json={"status": "Picked Up", "notes": "Picked up from customer address"},
        headers=headers
    )
    assert upd_res.status_code == 200, f"Update status failed: {upd_res.text}"
    print("Updated status to:", upd_res.json()["current_status"])

    # Get history
    hist_res = client.get(f"/api/tracking/{tracking_id}/history")
    assert hist_res.status_code == 200, f"History fetch failed: {hist_res.text}"
    events = hist_res.json()
    print(f"Tracking history has {len(events)} events:")
    for ev in events:
        print(f"  - [{ev['status']}] {ev['notes']}")

    # Get QR image
    img_res = client.get(f"/api/tracking/{tracking_id}/qr-image")
    assert img_res.status_code == 200, f"QR image fetch failed: {img_res.status_code}"
    print(f"QR PNG Image retrieved, size: {len(img_res.content)} bytes")

    # 3. Test Recycler Trust & Verification
    print("\n--- Testing Feature 3: Recycler Trust & Verification ---")
    trust_res = client.get("/api/recyclers/usr-recycler-econex/trust-score")
    assert trust_res.status_code == 200, f"Trust score fetch failed: {trust_res.text}"
    trust_data = trust_res.json()
    print("Recycler Trust Score Data:", trust_data)

    # Submit a review
    rev_res = client.post(
        "/api/recyclers/usr-recycler-econex/reviews",
        json={"rating": 5.0, "review_text": "Excellent recycling center, prompt pickup and digital certificate issued."},
        headers=headers
    )
    assert rev_res.status_code in (200, 201), f"Review submission failed: {rev_res.text}"
    print("Review response:", rev_res.json())

    # Get reviews
    revs_res = client.get("/api/recyclers/usr-recycler-econex/reviews")
    assert revs_res.status_code == 200
    print(f"Total reviews for recycler: {len(revs_res.json())}")

    # Re-check trust score after review
    trust_res2 = client.get("/api/recyclers/usr-recycler-econex/trust-score")
    print("Updated Trust Score after review:", trust_res2.json())

    # Admin verification update
    ver_res = client.put(
        "/api/admin/recyclers/usr-recycler-econex/verify",
        json={"is_verified": True, "verification_status": "approved"},
        headers=headers
    )
    assert ver_res.status_code == 200
    print("Admin verification update:", ver_res.json())

    print("\n>>> ALL ECONEX FEATURE ENDPOINTS PASSED VERIFICATION PERFECTLY! <<<")

if __name__ == "__main__":
    test_econex_features()
