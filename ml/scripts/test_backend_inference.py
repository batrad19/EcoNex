import urllib.request
import json
import uuid

def test_api():
    login_url = "http://127.0.0.1:8000/api/auth/login"
    data = json.dumps({"email": "demo@kabadiwala.ai", "password": "password123"}).encode('utf-8')
    req = urllib.request.Request(login_url, data=data, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req) as r:
        token_data = json.loads(r.read().decode())
    token = token_data['access_token']
    print("✅ Logged in successfully as demo user.")

    # Test Laptop
    boundary = uuid.uuid4().hex
    with open(r"C:\Users\HP\.gemini\antigravity\scratch\kabadiwala-connect-ai\frontend\public\samples\laptop.jpg", "rb") as f:
        file_bytes = f.read()

    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="laptop.jpg"\r\n'
        f"Content-Type: image/jpeg\r\n\r\n"
    ).encode('utf-8') + file_bytes + f"\r\n--{boundary}--\r\n".encode('utf-8')

    req_cls = urllib.request.Request(
        "http://127.0.0.1:8000/api/ai/classify",
        data=body,
        headers={
            'Content-Type': f'multipart/form-data; boundary={boundary}',
            'Authorization': f'Bearer {token}'
        }
    )
    with urllib.request.urlopen(req_cls) as r_cls:
        res = json.loads(r_cls.read().decode())
    print("\n================ LAPTOP CLASSIFICATION ================")
    print("Predicted Category :", res.get('predicted_category'))
    print("Display Name       :", res.get('display_name'))
    print("Confidence         :", res.get('confidence'))
    print("Is Confident       :", res.get('is_confident'))
    print("Top 3 Predictions  :", res.get('top3_predictions'))
    print("Carbon Offset      :", res.get('gadget_intelligence', {}).get('carbon_offset_kg'), "kg CO2e")
    print("Scrap Value INR    :", res.get('gadget_intelligence', {}).get('scrap_value_inr'))

    # Test Charger
    boundary2 = uuid.uuid4().hex
    with open(r"C:\Users\HP\.gemini\antigravity\scratch\kabadiwala-connect-ai\frontend\public\samples\charger.jpg", "rb") as f:
        ch_bytes = f.read()

    body2 = (
        f"--{boundary2}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="charger.jpg"\r\n'
        f"Content-Type: image/jpeg\r\n\r\n"
    ).encode('utf-8') + ch_bytes + f"\r\n--{boundary2}--\r\n".encode('utf-8')

    req_ch = urllib.request.Request(
        "http://127.0.0.1:8000/api/ai/classify",
        data=body2,
        headers={
            'Content-Type': f'multipart/form-data; boundary={boundary2}',
            'Authorization': f'Bearer {token}'
        }
    )
    with urllib.request.urlopen(req_ch) as r_ch:
        res_ch = json.loads(r_ch.read().decode())
    print("\n================ CHARGER CLASSIFICATION ================")
    print("Predicted Category :", res_ch.get('predicted_category'))
    print("Display Name       :", res_ch.get('display_name'))
    print("Confidence         :", res_ch.get('confidence'))

test_api()
