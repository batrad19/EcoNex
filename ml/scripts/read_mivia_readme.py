import urllib.request
import json
import base64

req = urllib.request.Request("https://api.github.com/repos/MiviaLab/IllegalWasteDumping/contents/README.md", headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as r:
    data = json.loads(r.read().decode())
    content = base64.b64decode(data['content']).decode('utf-8', errors='ignore')
    print("MIVIA README preview:")
    print(content[:1500])
