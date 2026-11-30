import urllib.request
import json

def check_url(name, url, headers=None):
    h = {'User-Agent': 'Mozilla/5.0'}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            print(f"[{name}] SUCCESS: status {r.status}, length {len(r.read())}")
    except Exception as e:
        print(f"[{name}] FAIL: {e}")

# 1. Zenodo AerialWaste API
check_url("Zenodo API", "https://zenodo.org/api/records/7991872")

# 2. HuggingFace India Waste Management
check_url("HuggingFace Dataset API", "https://huggingface.co/api/datasets/therajasekhar/india-public-waste-management")

# 3. PIB Government of India E-Waste
check_url("PIB E-Waste", "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2147876")

# 4. MIVIA Illegal Waste Dumping Repo
check_url("MIVIA GitHub", "https://api.github.com/repos/MiviaLab/IllegalWasteDumping")
