import urllib.request
import re
import json

url = 'https://data.mendeley.com/datasets/bndsgcspbx/1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=15) as r:
    html = r.read().decode('utf-8', errors='ignore')

idx = html.find('window.INITIAL_STATE = ')
if idx != -1:
    sub = html[idx + len('window.INITIAL_STATE = '):]
    # Find the end of this script or the semicolon
    end_idx = sub.find('</script>')
    if end_idx != -1:
        raw_json = sub[:end_idx].strip()
        if raw_json.endswith(';'):
            raw_json = raw_json[:-1].strip()
        try:
            state = json.loads(raw_json)
            snapshot = state.get('dataset', {}).get('snapshot', {})
            print("Files count in snapshot:", len(snapshot.get('files', [])))
            for f in snapshot.get('files', []):
                print(f"File ID: {f.get('id')}, name: {f.get('filename')}, size: {f.get('size')}, direct: {f.get('content_details', {}).get('download_url')}")
            print("\nState keys:", list(state.keys()))
            if 'files' in state:
                print("state['files']:", state['files'])
        except Exception as e:
            print("JSON parse error:", e)
            print("Prefix:", raw_json[:500])
else:
    print("Not found")
