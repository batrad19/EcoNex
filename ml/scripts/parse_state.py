import urllib.request
import re
import json

url = 'https://data.mendeley.com/datasets/bndsgcspbx/1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=15) as r:
    html = r.read().decode('utf-8', errors='ignore')

m = re.search(r'window\.INITIAL_STATE\s*=\s*(\{.*?\});', html)
if m:
    state_str = m.group(1)
    state = json.loads(state_str)
    dataset = state.get('dataset', {})
    print("Dataset keys:", dataset.keys())
    snapshot = dataset.get('snapshot', {})
    print("Files in snapshot:", len(snapshot.get('files', [])))
    for f in snapshot.get('files', []):
        print("File:", f.get('id'), f.get('filename'), f.get('size'), f.get('download_url'))
    # Also check if files are elsewhere in state
    for k, v in state.items():
        if 'file' in k.lower():
            print(f"Key {k}:", type(v))
else:
    print("Could not find window.INITIAL_STATE")
