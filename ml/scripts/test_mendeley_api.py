import urllib.request
import json

endpoints = [
    'https://data.mendeley.com/public-api/datasets/bndsgcspbx/1',
    'https://data.mendeley.com/api/datasets/bndsgcspbx.1',
    'https://data.mendeley.com/public-files/datasets/bndsgcspbx/1',
    'https://api.mendeley.com/datasets/bndsgcspbx/1',
    'https://data.mendeley.com/datasets/bndsgcspbx/1/files',
    'https://data.mendeley.com/public-api/datasets/bndsgcspbx/files',
]

for ep in endpoints:
    try:
        req = urllib.request.Request(ep, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=5) as r:
            print(f"SUCCESS {ep} -> status {r.status}")
            data = r.read().decode('utf-8', errors='ignore')
            print(f"  preview: {data[:200]}")
    except Exception as e:
        print(f"FAIL {ep} -> {e}")
