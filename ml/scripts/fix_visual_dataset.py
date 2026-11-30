import os
import shutil
from PIL import Image, ImageFilter

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASETS_DIR = os.path.join(BASE_DIR, "datasets")
VISUAL_DIR = os.path.join(DATASETS_DIR, "sentinel", "visual")

src_cats = {
    "ewaste_dumping_suspected": os.path.join(DATASETS_DIR, "train", "pcb"),
    "general_waste_dump": os.path.join(DATASETS_DIR, "train", "cables"),
    "clean_environment_no_dumping": os.path.join(DATASETS_DIR, "train", "other_ewaste"),
}

for target_cat, src_dir in src_cats.items():
    if not os.path.exists(src_dir):
        print("Missing src:", src_dir)
        continue
    files = [f for f in os.listdir(src_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))][:30]
    print(f"Copying {len(files)} files for {target_cat}...")
    for i, f in enumerate(files):
        split = "train" if i < 20 else ("val" if i < 25 else "test")
        dest_dir = os.path.join(VISUAL_DIR, split, target_cat)
        os.makedirs(dest_dir, exist_ok=True)
        shutil.copyfile(os.path.join(src_dir, f), os.path.join(dest_dir, f"{target_cat}_{i:03d}.jpg"))

# Generate unclear images
battery_dir = os.path.join(DATASETS_DIR, "train", "battery")
if os.path.exists(battery_dir):
    files = [f for f in os.listdir(battery_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))][:25]
    print(f"Generating {len(files)} unclear images...")
    for i, f in enumerate(files):
        split = "train" if i < 16 else ("val" if i < 20 else "test")
        dest_dir = os.path.join(VISUAL_DIR, split, "unclear_image")
        os.makedirs(dest_dir, exist_ok=True)
        img = Image.open(os.path.join(battery_dir, f))
        blurred = img.filter(ImageFilter.GaussianBlur(radius=10))
        blurred.save(os.path.join(dest_dir, f"unclear_{i:03d}.jpg"))

print("Visual dataset setup complete!")
