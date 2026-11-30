import urllib.request
import struct
import zlib
import io
from PIL import Image

url = 'https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded'
total_size = 2138154315
cd_size = 1758384
cd_offset = 2136395909

req_cd = urllib.request.Request(url, headers={
    'User-Agent': 'Mozilla/5.0',
    'Range': f'bytes={cd_offset}-{cd_offset + cd_size - 1}'
})
with urllib.request.urlopen(req_cd, timeout=20) as r:
    cd_data = r.read()

pos = 0
entries = []
while pos < len(cd_data):
    if cd_data[pos:pos+4] != b'PK\x01\x02':
        break
    header = cd_data[pos:pos+46]
    comp_method = struct.unpack('<H', header[10:12])[0]
    comp_size, uncomp_size = struct.unpack('<II', header[20:28])
    fname_len, extra_len, comment_len = struct.unpack('<HHH', header[28:34])
    local_offset = struct.unpack('<I', header[42:46])[0]
    fname = cd_data[pos+46:pos+46+fname_len].decode('utf-8', errors='ignore')
    if not fname.startswith('__MACOSX') and not fname.endswith('/'):
        entries.append({
            'name': fname,
            'method': comp_method,
            'comp_size': comp_size,
            'uncomp_size': uncomp_size,
            'offset': local_offset
        })
    pos += 46 + fname_len + extra_len + comment_len

e = [x for x in entries if 'Laptop/' in x['name']][0]
print(f"Fetching {e['name']}, comp_size: {e['comp_size']}, offset: {e['offset']}")

req_img = urllib.request.Request(url, headers={
    'User-Agent': 'Mozilla/5.0',
    'Range': f'bytes={e["offset"]}-{e["offset"] + 512 + e["comp_size"]}'
})
with urllib.request.urlopen(req_img, timeout=15) as r:
    img_data = r.read()

loc_fname_len, loc_extra_len = struct.unpack('<HH', img_data[26:30])
start_data = 30 + loc_fname_len + loc_extra_len
raw_compressed = img_data[start_data : start_data + e["comp_size"]]

if e['method'] == 8:
    decomp = zlib.decompress(raw_compressed, -15)
else:
    decomp = raw_compressed

img = Image.open(io.BytesIO(decomp))
print(f"SUCCESS: Extracted image: {e['name']}, format: {img.format}, size: {img.size}, mode: {img.mode}")
