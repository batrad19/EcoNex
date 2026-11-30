import urllib.request
import struct
import io

url = 'https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded'
total_size = 2138154315

# Read last 1MB to get EOCD and central directory
fetch_size = 1024 * 1024
req = urllib.request.Request(url, headers={
    'User-Agent': 'Mozilla/5.0',
    'Range': f'bytes={total_size - fetch_size}-{total_size - 1}'
})

with urllib.request.urlopen(req, timeout=15) as r:
    data = r.read()

eocd_pos = data.rfind(b'PK\x05\x06')
# EOCD structure: 4 bytes sig, 2 disk, 2 cd disk, 2 total entries disk, 2 total entries, 4 size of cd, 4 offset of cd
sig, disk, cd_disk, entries_disk, total_entries, cd_size, cd_offset = struct.unpack('<4sHHHHII', data[eocd_pos:eocd_pos+20])
print(f"Total entries: {total_entries}, CD size: {cd_size}, CD offset: {cd_offset}")

# If CD offset is within fetch_size
cd_start_in_tail = cd_offset - (total_size - fetch_size)
print("CD start in tail:", cd_start_in_tail)

if cd_start_in_tail < 0:
    # Need to fetch CD specifically
    req_cd = urllib.request.Request(url, headers={
        'User-Agent': 'Mozilla/5.0',
        'Range': f'bytes={cd_offset}-{cd_offset + cd_size - 1}'
    })
    with urllib.request.urlopen(req_cd, timeout=15) as r_cd:
        cd_data = r_cd.read()
else:
    cd_data = data[cd_start_in_tail:cd_start_in_tail + cd_size]

# Parse central directory headers (PK\x01\x02)
files = []
pos = 0
while pos < len(cd_data):
    if cd_data[pos:pos+4] != b'PK\x01\x02':
        break
    header = cd_data[pos:pos+46]
    fname_len, extra_len, comment_len = struct.unpack('<HHH', header[28:34])
    fname = cd_data[pos+46:pos+46+fname_len].decode('utf-8', errors='ignore')
    files.append(fname)
    pos += 46 + fname_len + extra_len + comment_len

print(f"Parsed {len(files)} filenames.")
folders = set()
for f in files:
    parts = f.split('/')
    if len(parts) > 1:
        folders.add(parts[0])
        if len(parts) > 2:
            folders.add(parts[0] + '/' + parts[1])
print("Top folders:", sorted(list(folders))[:20])
from collections import Counter
counts = Counter([f.split('/')[0] if '/' in f else 'root' for f in files])
print("Folder counts:", dict(counts))
