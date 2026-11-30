"""
EcoNex — Full ETID Dataset Downloader
Official Mendeley E-Tadweer Image Dataset (ETID) Downloader (2.13 GB)
Dataset: E-Tadweer Image Dataset (ETID)
DOI: 10.17632/bndsgcspbx.1
Licence: CC BY 4.0
"""
import os
import sys
import urllib.request
import zipfile

DATASET_URL = "https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded"
DEST_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "datasets", "raw")
ZIP_PATH = os.path.join(DEST_DIR, "etid_dataset.zip")

def download_full():
    os.makedirs(DEST_DIR, exist_ok=True)
    print(f"Downloading E-Tadweer Image Dataset (ETID) from Mendeley Data...")
    print(f"URL: {DATASET_URL}")
    print(f"Destination: {ZIP_PATH}")
    
    def reporthook(count, block_size, total_size):
        downloaded = count * block_size
        percent = min(100.0, downloaded * 100.0 / total_size) if total_size > 0 else 0
        mb_down = downloaded / (1024 * 1024)
        mb_total = total_size / (1024 * 1024) if total_size > 0 else 0
        sys.stdout.write(f"\rDownloading: {mb_down:.1f} MB / {mb_total:.1f} MB ({percent:.1f}%)")
        sys.stdout.flush()

    req = urllib.request.Request(DATASET_URL, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req) as response, open(ZIP_PATH, 'wb') as out_file:
        total_size = int(response.headers.get('content-length', 0))
        downloaded = 0
        block_size = 64 * 1024
        while True:
            chunk = response.read(block_size)
            if not chunk:
                break
            out_file.write(chunk)
            downloaded += len(chunk)
            percent = min(100.0, downloaded * 100.0 / total_size) if total_size > 0 else 0
            sys.stdout.write(f"\rDownloading: {downloaded/(1024*1024):.1f} MB / {total_size/(1024*1024):.1f} MB ({percent:.1f}%)")
            sys.stdout.flush()

    print("\nDownload finished! Extracting to datasets/raw/etid/...")
    extract_dir = os.path.join(DEST_DIR, "etid")
    with zipfile.ZipFile(ZIP_PATH, 'r') as z:
        z.extractall(extract_dir)
    print("Done! ETID dataset extracted successfully.")

if __name__ == "__main__":
    download_full()
