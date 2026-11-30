import urllib.request
import json

url = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=file:laptop+power+adapter&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=250&format=json'
req = urllib.request.Request(url, headers={'User-Agent': 'EcoNexClassifier/1.0 (https://econex.local; dev@econex.local)'})

with urllib.request.urlopen(req, timeout=10) as r:
    data = json.loads(r.read().decode('utf-8'))
    pages = data.get('query', {}).get('pages', {})
    for pid, p in pages.items():
        ii = p.get('imageinfo', [{}])[0]
        thumb = ii.get('thumburl')
        print("Title:", p.get('title'))
        print("Thumb:", thumb)
        if thumb:
            req_t = urllib.request.Request(thumb, headers={'User-Agent': 'EcoNexClassifier/1.0 (https://econex.local; dev@econex.local)'})
            with urllib.request.urlopen(req_t, timeout=5) as r_t:
                print(" -> Success, bytes:", len(r_t.read()))
