import urllib.request
import json

req = urllib.request.Request("https://api.github.com/repos/MiviaLab/IllegalWasteDumping/contents", headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as r:
        contents = json.loads(r.read().decode())
        print("Files in MIVIA repo:")
        for item in contents:
            print(" ", item['name'], item['type'], item.get('size'))
except Exception as e:
    print("Error:", e)
