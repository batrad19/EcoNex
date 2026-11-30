import urllib.request
import time

url = 'https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded'
test_bytes = 20 * 1024 * 1024  # 20MB
req = urllib.request.Request(url, headers={
    'User-Agent': 'Mozilla/5.0',
    'Range': f'bytes=0-{test_bytes - 1}'
})

t0 = time.time()
with urllib.request.urlopen(req, timeout=30) as r:
    data = r.read()
dur = time.time() - t0
speed_mb = (len(data) / (1024 * 1024)) / dur
print(f"Downloaded {len(data)/(1024*1024):.1f} MB in {dur:.2f}s -> {speed_mb:.2f} MB/s")
