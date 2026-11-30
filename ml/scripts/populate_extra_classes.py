"""
Populate charger_adapter, monitor, television, printer, and other_ewaste
using Wikimedia Commons pre-scaled thumbnails (iiurlwidth=250).
"""
import os
import io
import json
import urllib.request
import urllib.parse
from PIL import Image

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR = os.path.join(BASE_DIR, "datasets")
TRAIN_DIR = os.path.join(DATASET_DIR, "train")
VAL_DIR = os.path.join(DATASET_DIR, "val")
TEST_DIR = os.path.join(DATASET_DIR, "test")

HEADERS = {'User-Agent': 'EcoNexClassifier/1.0 (https://econex.local; dev@econex.local)'}

TARGET_CLASSES = {
    'charger_adapter': [
        "file:laptop power adapter",
        "file:ac adapter",
        "file:notebook power supply",
        "file:charger adapter"
    ],
    'monitor': [
        "file:computer monitor",
        "file:lcd monitor",
        "file:crt monitor"
    ],
    'television': [
        "file:television set",
        "file:flat screen tv",
        "file:crt television"
    ],
    'printer': [
        "file:laser printer",
        "file:inkjet printer",
        "file:office printer"
    ],
    'other_ewaste': [
        "file:coffee mug ceramic",
        "file:apple fruit red",
        "file:wooden chair",
        "file:plastic water bottle"
    ]
}

def fetch_thumbs(query, limit=15):
    encoded = urllib.parse.quote(query)
    url = f"https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch={encoded}&gsrnamespace=6&gsrlimit={limit}&prop=imageinfo&iiprop=url&iiurlwidth=250&format=json"
    req = urllib.request.Request(url, headers=HEADERS)
    thumbs = []
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            data = json.loads(r.read().decode('utf-8'))
            pages = data.get('query', {}).get('pages', {})
            for pid, p in pages.items():
                ii = p.get('imageinfo', [{}])[0]
                t_url = ii.get('thumburl')
                if t_url:
                    thumbs.append(t_url)
    except Exception as e:
        print(f"  Warning on query '{query}': {e}", flush=True)
    return thumbs

def download_thumb(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=10) as r:
        raw = r.read()
    img = Image.open(io.BytesIO(raw))
    if img.mode != 'RGB':
        img = img.convert('RGB')
    return img

def main():
    print("Populating target classes with real thumbnails...", flush=True)

    for class_name, queries in TARGET_CLASSES.items():
        print(f"\nProcessing '{class_name}'...", flush=True)
        all_thumbs = []
        for q in queries:
            all_thumbs.extend(fetch_thumbs(q, limit=12))
        
        all_thumbs = list(dict.fromkeys(all_thumbs))
        print(f"  Found {len(all_thumbs)} unique thumbnail URLs.", flush=True)
        
        downloaded_imgs = []
        for t_url in all_thumbs:
            try:
                img = download_thumb(t_url)
                downloaded_imgs.append(img)
                if len(downloaded_imgs) >= 30:
                    break
            except Exception:
                continue

        print(f"  Successfully downloaded {len(downloaded_imgs)} images for '{class_name}'.", flush=True)

        if not downloaded_imgs:
            continue

        n_train = max(1, int(len(downloaded_imgs) * 0.8))
        n_val = max(1, int(len(downloaded_imgs) * 0.1))
        train_imgs = downloaded_imgs[:n_train]
        val_imgs = downloaded_imgs[n_train:n_train+n_val]
        test_imgs = downloaded_imgs[n_train+n_val:]
        if not test_imgs and len(val_imgs) > 1:
            test_imgs = [val_imgs.pop()]

        for split, split_dir, imgs in [('train', TRAIN_DIR, train_imgs), ('val', VAL_DIR, val_imgs), ('test', TEST_DIR, test_imgs)]:
            cat_dir = os.path.join(split_dir, class_name)
            os.makedirs(cat_dir, exist_ok=True)
            for idx, img in enumerate(imgs):
                img_resized = img.resize((224, 224), Image.Resampling.LANCZOS)
                img_resized.save(os.path.join(cat_dir, f"{class_name}_{idx:03d}.jpg"), quality=90)

    # Clean up any empty directories
    for split_dir in [TRAIN_DIR, VAL_DIR, TEST_DIR]:
        for d in os.listdir(split_dir):
            full_path = os.path.join(split_dir, d)
            if os.path.isdir(full_path) and len(os.listdir(full_path)) == 0:
                print(f"Removing empty directory: {full_path}")
                os.rmdir(full_path)

    print("\nDataset census across splits:", flush=True)
    for split, sdir in [('Train', TRAIN_DIR), ('Val', VAL_DIR), ('Test', TEST_DIR)]:
        cats = [d for d in os.listdir(sdir) if os.path.isdir(os.path.join(sdir, d))]
        total = sum(len(os.listdir(os.path.join(sdir, c))) for c in cats)
        print(f"  {split} set: {len(cats)} classes, {total} total images: {cats}", flush=True)

if __name__ == '__main__':
    main()
