import urllib.request
import re
import json

url = 'https://data.mendeley.com/datasets/bndsgcspbx/1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'})
with urllib.request.urlopen(req, timeout=15) as r:
    html = r.read().decode('utf-8', errors='ignore')

# Search for any json or file links
print("Searching for zip or download matches:")
matches = re.findall(r'href="([^"]+)"', html)
for m in matches:
    if any(k in m.lower() for k in ['zip', 'download', 'file', 'etid', 'tadweer']):
        print("  match href:", m)

# Search for script contents or data attributes
scripts = re.findall(r'<script[^>]*>(.*?)</script>', html, re.DOTALL)
for i, s in enumerate(scripts):
    if 'bndsgcspbx' in s or 'files' in s:
        print(f"Script {i} has keywords, length {len(s)}")
        # Look for url pattern
        urls = re.findall(r'https?://[^\s",]+', s)
        for u in urls[:10]:
            print(f"   script url: {u}")
