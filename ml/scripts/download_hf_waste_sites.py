import os
import urllib.request
import pandas as pd

DEST_DIR = r"C:\Users\HP\.gemini\antigravity\scratch\kabadiwala-connect-ai\ml\datasets\sentinel"
os.makedirs(DEST_DIR, exist_ok=True)
PARQUET_FILE = os.path.join(DEST_DIR, "india_waste_sites.parquet")

url = "https://huggingface.co/datasets/therajasekhar/india-public-waste-management/resolve/main/data/waste_sites.parquet"
print("Downloading India Public Waste Management Sites parquet (2.8 MB)...")
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as r, open(PARQUET_FILE, "wb") as f:
    f.write(r.read())

print("Downloaded! Reading parquet...")
df = pd.read_parquet(PARQUET_FILE)
print("Shape:", df.shape)
print("Columns:", df.columns.tolist())
print("\nSample records:")
print(df.head(3).to_dict(orient='records'))
if 'state' in df.columns:
    print("\nTop states/UTs by sites:")
    print(df['state'].value_counts().head(10))
