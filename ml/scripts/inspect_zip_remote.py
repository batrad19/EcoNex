import urllib.request
import io
import zipfile

url = 'https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded'
total_size = 2138154315

# Read last 512KB
req = urllib.request.Request(url, headers={
    'User-Agent': 'Mozilla/5.0',
    'Range': f'bytes={total_size - 512*1024}-{total_size - 1}'
})

try:
    with urllib.request.urlopen(req, timeout=15) as r:
        data = r.read()
        print("Read tail bytes:", len(data))
        # Search for End of Central Directory record (PK\x05\x06)
        eocd_pos = data.rfind(b'PK\x05\x06')
        print("EOCD found at offset:", eocd_pos)
        if eocd_pos != -1:
            print("Zip tail valid!")
except Exception as e:
    print("Error:", e)
