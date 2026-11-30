import urllib.request
import json

base = 'https://data.mendeley.com'
endpoints = [
    '/public-api/datasets/bndsgcspbx/1/files',
    '/public-api/datasets/bndsgcspbx/files',
    '/public-api/datasets/bndsgcspbx/1',
    '/api/datasets-v2/datasets/bndsgcspbx/files',
    '/api/datasets-v2/datasets/bndsgcspbx/1/files',
    '/datasets/bndsgcspbx/1/files',
]

for ep in endpoints:
    url = base + ep
    try:
        req = urllib.request.Request(url, headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Referer': 'https://data.mendeley.com/datasets/bndsgcspbx/1',
        })
        with urllib.request.urlopen(req, timeout=10) as r:
            data = r.read().decode('utf-8', errors='ignore')
            print(f"SUCCESS {ep} -> {r.status}, length {len(data)}")
            print("  sample:", data[:300])
    except Exception as e:
        print(f"FAIL {ep} -> {e}")
