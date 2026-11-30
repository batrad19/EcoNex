import urllib.request

url = "https://upload.wikimedia.org/wikipedia/commons/7/79/Lenovo_65W_20V_AC_adapter_%28FRU_42T5283%29_for_ThinkPad_laptops.jpg"
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
try:
    with urllib.request.urlopen(req, timeout=10) as r:
        print("Status:", r.status, "Length:", len(r.read()))
except Exception as e:
    print("Error:", e)
