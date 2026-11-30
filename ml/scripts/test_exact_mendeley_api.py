import urllib.request
import json

url = 'https://data.mendeley.com/public-api/datasets/bndsgcspbx/files?folder_id=root&version=1&$start=0&$limit=1000'
req = urllib.request.Request(url, headers={
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    'Accept': 'application/vnd.mendeley-public-dataset.1+json',
    'Referer': 'https://data.mendeley.com/datasets/bndsgcspbx/1',
})

try:
    with urllib.request.urlopen(req, timeout=15) as r:
        print("Status:", r.status)
        data = json.loads(r.read().decode('utf-8'))
        print("Response type:", type(data))
        if isinstance(data, list):
            print("Files count:", len(data))
            for f in data:
                print("  File:", f.get('id'), f.get('filename'), f.get('size'), f.get('content_details', {}).get('download_url'))
        elif isinstance(data, dict):
            print("Keys:", data.keys())
            for k in ['files', 'folders', 'data']:
                if k in data:
                    print(f"  {k} count:", len(data[k]))
                    for item in data[k][:5]:
                        print("   item:", item)
except Exception as e:
    print("Error:", e)
