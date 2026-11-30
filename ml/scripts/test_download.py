import urllib.request

url = 'https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded'
req = urllib.request.Request(url, headers={
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    'Range': 'bytes=0-1024',
})

try:
    with urllib.request.urlopen(req, timeout=15) as r:
        print("Status:", r.status)
        print("Headers:", dict(r.headers))
        chunk = r.read(100)
        print("Read bytes:", len(chunk), "Prefix:", chunk[:10])
except Exception as e:
    print("Error:", e)
