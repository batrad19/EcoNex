import os
import zipfile

SRC = r"C:\Users\HP\.gemini\antigravity\scratch\kabadiwala-connect-ai"
DEST_ZIP = r"C:\Users\HP\.gemini\antigravity\brain\c33d100d-6d8d-4076-8da6-a853e80c6a0a\econex.zip"

EXCLUDE_DIRS = {'node_modules', '.git', '__pycache__', 'dist', '.vite', 'venv', '.venv'}

print("Packaging EcoNex into econex.zip...")
with zipfile.ZipFile(DEST_ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk(SRC):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS and not d.startswith('.')]
        for f in files:
            if f.endswith(('.pyc', '.pth.tmp')) or f.startswith('.'):
                continue
            full_path = os.path.join(root, f)
            rel_path = os.path.relpath(full_path, SRC)
            # Exclude raw 2GB datasets from zip
            if "ml" + os.sep + "datasets" + os.sep + "raw" in rel_path:
                continue
            z.write(full_path, rel_path)

size_mb = os.path.getsize(DEST_ZIP) / (1024 * 1024)
print(f"✅ Created {DEST_ZIP} ({size_mb:.2f} MB)")
