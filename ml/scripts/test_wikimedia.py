import urllib.request
import json

# Test Wikimedia Commons API for "laptop charger" or "ac adapter"
url = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=laptop%20charger%20adapter&gsrlimit=10&prop=imageinfo&iiprop=url|size&format=json'
req = urllib.request.Request(url, headers={'User-Agent': 'EcoNexMLBot/1.0 (contact@econex.local)'})

try:
    with urllib.request.urlopen(req, timeout=10) as r:
        data = json.loads(r.read().decode('utf-8'))
        pages = data.get('query', {}).get('pages', {})
        print(f"Found {len(pages)} images:")
        for pid, p in pages.items():
            ii = p.get('imageinfo', [{}])[0]
            print(" ", p.get('title'), "->", ii.get('url'))
except Exception as e:
    print("Error:", e)
