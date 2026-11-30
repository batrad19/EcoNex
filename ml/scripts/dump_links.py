import re

with open('C:/Users/HP/.gemini/antigravity/scratch/kabadiwala-connect-ai/ml/scripts/check_etid.py') as f:
    pass

import urllib.request
url = 'https://data.mendeley.com/datasets/bndsgcspbx/1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
with urllib.request.urlopen(req, timeout=12) as r:
    html = r.read().decode('utf-8', errors='ignore')

# Search for any data-url or zip or file download pattern
matches = re.findall(r'https?://[^\s"\'<>]+(?:mendeley|download|files|bndsgcspbx)[^\s"\'<>]*', html)
print("Matches count:", len(matches))
for m in list(set(matches))[:20]:
    print(" ", m)

# Search for zip or filename
zips = re.findall(r'[\w\.-]+\.zip', html)
print("Zips:", set(zips))
