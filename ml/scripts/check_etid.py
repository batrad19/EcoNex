import urllib.request
import re
import json

url = 'https://data.mendeley.com/datasets/bndsgcspbx/1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
try:
    with urllib.request.urlopen(req, timeout=12) as r:
        html = r.read().decode('utf-8', errors='ignore')

    print("HTML length:", len(html))
    # Look for Mendeley data json embedded
    json_blobs = re.findall(r'<script id="__NEXT_DATA__" type="application/json">(.+?)</script>', html)
    if json_blobs:
        data = json.loads(json_blobs[0])
        print("NEXT_DATA found!")
        props = data.get('props', {}).get('pageProps', {}).get('dataset', {})
        print("Dataset name:", props.get('name'))
        files = props.get('files', [])
        print("Files count:", len(files))
        for f in files:
            print("  Filename:", f.get('filename'))
            print("  Size:", f.get('size'))
            print("  Download:", f.get('downloadUrl') or f.get('download_url'))
    else:
        links = re.findall(r'href="([^"]+file_downloaded[^"]*)"', html)
        print("Download links found:", links)
except Exception as e:
    print("Error:", e)
