"""
Download and prepare real E-Waste dataset for EcoNex.
Extracts real images from Mendeley E-Tadweer Image Dataset (ETID)
and enriches with charger_adapter, monitor, television, printer, and non-e-waste samples.
"""
import os
import io
import zlib
import struct
import json
import random
import urllib.request
import urllib.parse
from PIL import Image

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR = os.path.join(BASE_DIR, "datasets")
TRAIN_DIR = os.path.join(DATASET_DIR, "train")
VAL_DIR = os.path.join(DATASET_DIR, "val")
TEST_DIR = os.path.join(DATASET_DIR, "test")

ETID_URL = 'https://data.mendeley.com/public-files/datasets/bndsgcspbx/files/9958975f-6e02-4525-89e9-8c960f8c779c/file_downloaded'
CD_SIZE = 1758384
CD_OFFSET = 2136395909

ETID_MAPPING = {
    'Laptop': 'laptop',
    'Mobile': 'mobile_phone',
    'Battery': 'battery',
    'Cable': 'cables',
    'Keyboard': 'keyboard',
    'Mouse': 'mouse',
    'PCB': 'pcb'
}

def get_etid_entries():
    print("[1/5] Fetching ETID Central Directory from Mendeley...", flush=True)
    req = urllib.request.Request(ETID_URL, headers={
        'User-Agent': 'Mozilla/5.0',
        'Range': f'bytes={CD_OFFSET}-{CD_OFFSET + CD_SIZE - 1}'
    })
    with urllib.request.urlopen(req, timeout=30) as r:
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

    print(f"  Found {len(entries)} valid ETID image entries.", flush=True)
    return entries

def extract_image(e):
    req = urllib.request.Request(ETID_URL, headers={
        'User-Agent': 'Mozilla/5.0',
        'Range': f'bytes={e["offset"]}-{e["offset"] + 1024 + e["comp_size"]}'
    })
    with urllib.request.urlopen(req, timeout=15) as r:
        raw = r.read()
    
    loc_fname_len, loc_extra_len = struct.unpack('<HH', raw[26:30])
    start = 30 + loc_fname_len + loc_extra_len
    raw_comp = raw[start : start + e["comp_size"]]
    if e['method'] == 8:
        decomp = zlib.decompress(raw_comp, -15)
    else:
        decomp = raw_comp
    
    img = Image.open(io.BytesIO(decomp))
    if img.mode != 'RGB':
        img = img.convert('RGB')
    return img

def fetch_wikimedia_images(query, max_count=35):
    encoded = urllib.parse.quote(query)
    url = f"https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=file:{encoded}&gsrnamespace=6&gsrlimit={max_count}&prop=imageinfo&iiprop=url|mime&format=json"
    req = urllib.request.Request(url, headers={'User-Agent': 'EcoNexMLBot/1.0 (contact@econex.local)'})
    images = []
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            data = json.loads(r.read().decode('utf-8'))
            pages = data.get('query', {}).get('pages', {})
            for pid, p in pages.items():
                ii = p.get('imageinfo', [{}])[0]
                img_url = ii.get('url')
                mime = ii.get('mime', '')
                if img_url and any(ext in mime.lower() for ext in ['jpeg', 'jpg', 'png']):
                    images.append(img_url)
    except Exception as ex:
        print(f"  Warning searching wikimedia for {query}: {ex}", flush=True)
    return images

def download_external_image(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
    with urllib.request.urlopen(req, timeout=12) as r:
        img_data = r.read()
    img = Image.open(io.BytesIO(img_data))
    if img.mode != 'RGB':
        img = img.convert('RGB')
    return img

def main():
    random.seed(42)
    for split_dir in [TRAIN_DIR, VAL_DIR, TEST_DIR]:
        os.makedirs(split_dir, exist_ok=True)

    entries = get_etid_entries()

    print("\n[2/5] Processing ETID real categories...", flush=True)
    etid_groups = {cat: [] for cat in ETID_MAPPING.keys()}
    for e in entries:
        for folder_name in ETID_MAPPING.keys():
            if f"/{folder_name}/" in e['name'] or f"\\{folder_name}\\" in e['name']:
                etid_groups[folder_name].append(e)
                break

    for folder_name, app_cat in ETID_MAPPING.items():
        train_cat_dir = os.path.join(TRAIN_DIR, app_cat)
        if os.path.exists(train_cat_dir) and len(os.listdir(train_cat_dir)) >= 20:
            print(f"  Category '{app_cat}' already prepared ({len(os.listdir(train_cat_dir))} images), skipping.", flush=True)
            continue

        candidates = etid_groups[folder_name]
        random.shuffle(candidates)
        selected = candidates[:35]
        print(f"  Extracting {len(selected)} real images for '{app_cat}' (from ETID {folder_name})...", flush=True)
        extracted_imgs = []
        for e in selected:
            try:
                img = extract_image(e)
                extracted_imgs.append(img)
            except Exception:
                continue

        n_train = int(len(extracted_imgs) * 0.8)
        n_val = int(len(extracted_imgs) * 0.1)
        train_imgs = extracted_imgs[:n_train]
        val_imgs = extracted_imgs[n_train:n_train+n_val]
        test_imgs = extracted_imgs[n_train+n_val:]

        for split, split_dir, imgs in [('train', TRAIN_DIR, train_imgs), ('val', VAL_DIR, val_imgs), ('test', TEST_DIR, test_imgs)]:
            cat_dir = os.path.join(split_dir, app_cat)
            os.makedirs(cat_dir, exist_ok=True)
            for idx, img in enumerate(imgs):
                img_resized = img.resize((224, 224), Image.Resampling.LANCZOS)
                img_resized.save(os.path.join(cat_dir, f"{app_cat}_etid_{idx:03d}.jpg"), quality=90)

    # 3. Charger / Power Adapter
    print("\n[3/5] Adding charger_adapter images...", flush=True)
    charger_cat_dir = os.path.join(TRAIN_DIR, "charger_adapter")
    if not (os.path.exists(charger_cat_dir) and len(os.listdir(charger_cat_dir)) >= 15):
        charger_queries = ["laptop power adapter", "notebook ac adapter", "apple charger adapter", "wall charger adapter"]
        charger_urls = []
        for q in charger_queries:
            urls = fetch_wikimedia_images(q, max_count=10)
            charger_urls.extend(urls)
        charger_urls = list(dict.fromkeys(charger_urls))[:35]
        print(f"  Found {len(charger_urls)} charger adapter images to download.", flush=True)
        charger_imgs = []
        for url in charger_urls:
            try:
                img = download_external_image(url)
                charger_imgs.append(img)
            except Exception:
                continue

        n_train = int(len(charger_imgs) * 0.8)
        n_val = int(len(charger_imgs) * 0.1)
        for split, split_dir, imgs in [('train', TRAIN_DIR, charger_imgs[:n_train]), ('val', VAL_DIR, charger_imgs[n_train:n_train+n_val]), ('test', TEST_DIR, charger_imgs[n_train+n_val:])]:
            cat_dir = os.path.join(split_dir, "charger_adapter")
            os.makedirs(cat_dir, exist_ok=True)
            for idx, img in enumerate(imgs):
                img_resized = img.resize((224, 224), Image.Resampling.LANCZOS)
                img_resized.save(os.path.join(cat_dir, f"charger_adapter_{idx:03d}.jpg"), quality=90)

    # 4. Monitor & TV & Printer
    print("\n[4/5] Adding monitor, television, and printer images...", flush=True)
    extra_cats = {
        'monitor': ['computer monitor display', 'lcd monitor screen'],
        'television': ['television set crt', 'flat screen television tv'],
        'printer': ['laser printer', 'inkjet printer']
    }
    for cat_name, queries in extra_cats.items():
        cat_dir_check = os.path.join(TRAIN_DIR, cat_name)
        if os.path.exists(cat_dir_check) and len(os.listdir(cat_dir_check)) >= 15:
            continue
        urls = []
        for q in queries:
            urls.extend(fetch_wikimedia_images(q, max_count=10))
        urls = list(dict.fromkeys(urls))[:30]
        downloaded = []
        for u in urls:
            try:
                downloaded.append(download_external_image(u))
            except Exception:
                continue
        n_train = int(len(downloaded) * 0.8)
        n_val = int(len(downloaded) * 0.1)
        for split, split_dir, imgs in [('train', TRAIN_DIR, downloaded[:n_train]), ('val', VAL_DIR, downloaded[n_train:n_train+n_val]), ('test', TEST_DIR, downloaded[n_train+n_val:])]:
            cat_dir = os.path.join(split_dir, cat_name)
            os.makedirs(cat_dir, exist_ok=True)
            for idx, img in enumerate(imgs):
                img_resized = img.resize((224, 224), Image.Resampling.LANCZOS)
                img_resized.save(os.path.join(cat_dir, f"{cat_name}_{idx:03d}.jpg"), quality=90)

    # 5. Non-E-Waste Rejection samples
    print("\n[5/5] Adding non-e-waste negative samples...", flush=True)
    neg_dir_check = os.path.join(TRAIN_DIR, "other_ewaste")
    if not (os.path.exists(neg_dir_check) and len(os.listdir(neg_dir_check)) >= 15):
        non_ewaste_queries = ["coffee cup mug", "apple fruit red", "wooden chair furniture", "plastic water bottle"]
        non_ewaste_urls = []
        for q in non_ewaste_queries:
            non_ewaste_urls.extend(fetch_wikimedia_images(q, max_count=8))
        non_ewaste_urls = list(dict.fromkeys(non_ewaste_urls))[:30]
        downloaded_neg = []
        for u in non_ewaste_urls:
            try:
                downloaded_neg.append(download_external_image(u))
            except Exception:
                continue
        n_train = int(len(downloaded_neg) * 0.8)
        n_val = int(len(downloaded_neg) * 0.1)
        for split, split_dir, imgs in [('train', TRAIN_DIR, downloaded_neg[:n_train]), ('val', VAL_DIR, downloaded_neg[n_train:n_train+n_val]), ('test', TEST_DIR, downloaded_neg[n_train+n_val:])]:
            cat_dir = os.path.join(split_dir, "other_ewaste")
            os.makedirs(cat_dir, exist_ok=True)
            for idx, img in enumerate(imgs):
                img_resized = img.resize((224, 224), Image.Resampling.LANCZOS)
                img_resized.save(os.path.join(cat_dir, f"non_ewaste_{idx:03d}.jpg"), quality=90)

    print("\n[SUCCESS] Dataset preparation complete!", flush=True)
    for split, sdir in [('Train', TRAIN_DIR), ('Val', VAL_DIR), ('Test', TEST_DIR)]:
        cats = [d for d in os.listdir(sdir) if os.path.isdir(os.path.join(sdir, d))]
        total = sum(len(os.listdir(os.path.join(sdir, c))) for c in cats)
        print(f"  {split} set: {len(cats)} classes, {total} total images", flush=True)

if __name__ == '__main__':
    main()
