import urllib.request
import re

orig_url = "https://upload.wikimedia.org/wikipedia/commons/7/79/Lenovo_65W_20V_AC_adapter_%28FRU_42T5283%29_for_ThinkPad_laptops.jpg"
# Convert to thumb url
# pattern: /wikipedia/commons/x/yy/filename.jpg -> /wikipedia/commons/thumb/x/yy/filename.jpg/320px-filename.jpg
parts = orig_url.split('/wikipedia/commons/')
fname = parts[1].split('/')[-1]
thumb_url = f"https://upload.wikimedia.org/wikipedia/commons/thumb/{parts[1]}/320px-{fname}"
print("Thumb URL:", thumb_url)

req = urllib.request.Request(thumb_url, headers={'User-Agent': 'EcoNexClassifier/1.0 (https://econex.local; dev@econex.local)'})
try:
    with urllib.request.urlopen(req, timeout=10) as r:
        print("Status:", r.status, "Length:", len(r.read()))
except Exception as e:
    print("Error:", e)
