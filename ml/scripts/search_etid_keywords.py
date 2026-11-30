import io
import zlib
import struct
import urllib.request

ETID_URL = 'https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded'
CD_SIZE = 1758384
CD_OFFSET = 2136395909

req = urllib.request.Request(ETID_URL, headers={'User-Agent': 'Mozilla/5.0', 'Range': f'bytes={CD_OFFSET}-{CD_OFFSET + CD_SIZE - 1}'})
with urllib.request.urlopen(req) as r:
    cd_data = r.read()

pos = 0
matches = []
while pos < len(cd_data):
    if cd_data[pos:pos+4] != b'PK\x01\x02':
        break
    header = cd_data[pos:pos+46]
    fname_len = struct.unpack('<H', header[28:30])[0]
    fname = cd_data[pos+46:pos+46+fname_len].decode('utf-8', errors='ignore')
    if any(k in fname.lower() for k in ['charger', 'adapter', 'monitor', 'screen', 'tv', 'printer']):
        matches.append(fname)
    pos += 46 + fname_len + struct.unpack('<H', header[30:32])[0] + struct.unpack('<H', header[32:34])[0]

print(f"Matches in ETID: {len(matches)}")
for m in matches[:20]:
    print(" ", m)
