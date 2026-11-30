import urllib.request
import io
import json

url = "https://huggingface.co/datasets/therajasekhar/india-public-waste-management/raw/main/sources.json"
try:
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req) as r:
        sources = json.loads(r.read().decode())
        print("Sources count:", len(sources))
        print("Sample source:", sources[0] if sources else None)
except Exception as e:
    print("Error:", e)

# Test parquet header
p_url = "https://huggingface.co/datasets/therajasekhar/india-public-waste-management/resolve/main/data/waste_sites.parquet"
try:
    req = urllib.request.Request(p_url, headers={'User-Agent': 'Mozilla/5.0', 'Range': 'bytes=0-1024'})
    with urllib.request.urlopen(req) as r:
        print("Parquet status:", r.status, "Length:", len(r.read()), "Headers:", r.headers.get('content-range'))
except Exception as e:
    print("Parquet fetch error:", e)
