import os
import shutil

BASE_DIR = r"C:\Users\HP\.gemini\antigravity\scratch\kabadiwala-connect-ai"
SRC_DIR = os.path.join(BASE_DIR, "ml", "datasets")
DEST_DIR = os.path.join(BASE_DIR, "frontend", "public", "samples")
os.makedirs(DEST_DIR, exist_ok=True)

samples = {
    "laptop.jpg": ("test", "laptop"),
    "charger.jpg": ("test", "charger_adapter"),
    "phone.jpg": ("test", "mobile_phone"),
    "pcb.jpg": ("test", "pcb"),
    "battery.jpg": ("test", "battery"),
    "keyboard.jpg": ("test", "keyboard"),
}

for out_name, (split, cat) in samples.items():
    cat_dir = os.path.join(SRC_DIR, split, cat)
    if os.path.exists(cat_dir) and os.listdir(cat_dir):
        files = [f for f in os.listdir(cat_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
        if files:
            src_file = os.path.join(cat_dir, files[0])
            dest_file = os.path.join(DEST_DIR, out_name)
            shutil.copyfile(src_file, dest_file)
            print(f"Copied {src_file} -> {dest_file}")
    else:
        # Fallback to train
        cat_dir = os.path.join(SRC_DIR, "train", cat)
        files = [f for f in os.listdir(cat_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
        if files:
            src_file = os.path.join(cat_dir, files[0])
            dest_file = os.path.join(DEST_DIR, out_name)
            shutil.copyfile(src_file, dest_file)
            print(f"Copied from train {src_file} -> {dest_file}")

print("Samples prepared:", os.listdir(DEST_DIR))
