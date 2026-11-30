import urllib.request
import json

req = urllib.request.Request("https://huggingface.co/api/datasets/therajasekhar/india-public-waste-management", headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as r:
    data = json.loads(r.read().decode())

print("Hugging Face Dataset Metadata:")
print("Id:", data.get('id'))
print("Author:", data.get('author'))
print("Description:", data.get('description', '')[:300])
print("Tags:", data.get('tags'))
print("Files:", [s.get('rfilename') for s in data.get('siblings', [])])

# Check Zenodo with standard browser user agent
req_z = urllib.request.Request("https://zenodo.org/records/7991872", headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'})
try:
    with urllib.request.urlopen(req_z, timeout=10) as r_z:
        print("\nZenodo Webpage HTTP:", r_z.status)
        html = r_z.read().decode('utf-8', errors='ignore')
        import re
        files = re.findall(r'href="([^"]+files/[^"]+)"', html)
        print("Zenodo download files found:", files[:5])
except Exception as ex:
    print("\nZenodo Webpage Error:", ex)
