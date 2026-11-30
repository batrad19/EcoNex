import urllib.request
import re

url = 'https://data.mendeley.com/datasets/bndsgcspbx/1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=15) as r:
    html = r.read().decode('utf-8', errors='ignore')

# Find all script src
srcs = re.findall(r'<script[^>]+src="([^"]+)"', html)
print("Scripts found:", len(srcs))
for s in srcs:
    print("  src:", s)

# Let's inspect the main bundle
for s in srcs:
    if 'bundle' in s or 'main' in s or 'app' in s:
        script_url = s if s.startswith('http') else ('https://data.mendeley.com' + s)
        print("Fetching bundle:", script_url)
        try:
            req_js = urllib.request.Request(script_url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req_js, timeout=15) as r_js:
                js_content = r_js.read().decode('utf-8', errors='ignore')
                print("JS length:", len(js_content))
                matches = re.findall(r'/public-api/datasets[^\'"` ]+', js_content)
                print("Matches for /public-api/datasets:", set(matches))
                files_matches = re.findall(r'files\?[^\'"` ]+', js_content)
                print("Matches for files?:", set(files_matches[:10]))
        except Exception as e:
            print("Error fetching JS:", e)
