import urllib.request
import json

url = 'https://data.mendeley.com/datasets/bndsgcspbx/1'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=15) as r:
    html = r.read().decode('utf-8', errors='ignore')

idx = html.find('window.INITIAL_STATE = ')
sub = html[idx + len('window.INITIAL_STATE = '):]
end_idx = sub.find('</script>')
raw_json = sub[:end_idx].strip()

# Find valid JSON by decoder raw_decode
decoder = json.JSONDecoder()
obj, end = decoder.raw_decode(raw_json)
print("Decoded successfully! End at:", end)
snapshot = obj.get('dataset', {}).get('snapshot', {})
files = snapshot.get('files', [])
print("Files count in snapshot:", len(files))
for f in files:
    print(f"File: {f.get('id')}, name: {f.get('filename')}, size: {f.get('size')}, details: {f.get('content_details')}")
print("Other keys in dataset:", obj.get('dataset', {}).keys())
print("Other state keys:", obj.keys())
if 'files' in obj:
    print("Files obj:", obj['files'])
