import urllib.request
import re

url = 'https://data.mendeley.com/datasets/bundle.js?c2c2cda645a5424c6f37'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=15) as r:
    js = r.read().decode('utf-8', errors='ignore')

idx = js.find('application/vnd.mendeley-public-dataset')
while idx != -1:
    print("Found Accept header around idx:", idx)
    print(js[max(0, idx-50): min(len(js), idx+120)])
    print("-" * 50)
    idx = js.find('application/vnd.mendeley-public-dataset', idx + 1)
