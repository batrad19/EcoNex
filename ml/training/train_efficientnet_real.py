"""
Train EfficientNet-B0 on real E-Waste dataset (ETID + EcoNex categories).
Applies transfer learning with ImageNet pretrained backbone, custom head,
and fine-tunes top feature blocks.
Saves FULL model weights (backbone + head) to ml/saved_models/efficientnet_best.pth.
"""
import os
import json
import time
import copy
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms, models

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR = os.path.join(BASE_DIR, "datasets")
TRAIN_DIR = os.path.join(DATASET_DIR, "train")
VAL_DIR = os.path.join(DATASET_DIR, "val")
TEST_DIR = os.path.join(DATASET_DIR, "test")
SAVED_MODELS_DIR = os.path.join(BASE_DIR, "saved_models")
os.makedirs(SAVED_MODELS_DIR, exist_ok=True)

MODEL_OUT_PATH = os.path.join(SAVED_MODELS_DIR, "efficientnet_best.pth")
CLASS_MAP_PATH = os.path.join(SAVED_MODELS_DIR, "class_to_idx.json")

def main():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")

    # Data Transforms
    train_transform = transforms.Compose([
        transforms.RandomResizedCrop(224, scale=(0.8, 1.0)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomRotation(degrees=15),
        transforms.ColorJitter(brightness=0.2, contrast=0.2),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    val_transform = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    # Datasets
    train_dataset = datasets.ImageFolder(TRAIN_DIR, transform=train_transform)
    val_dataset = datasets.ImageFolder(VAL_DIR, transform=val_transform)

    class_to_idx = train_dataset.class_to_idx
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    num_classes = len(class_to_idx)

    print(f"Loaded {len(train_dataset)} training images across {num_classes} classes.")
    print(f"Loaded {len(val_dataset)} validation images.")
    print("Class mapping:", class_to_idx)

    # Save class_to_idx.json
    with open(CLASS_MAP_PATH, "w") as f:
        json.dump(class_to_idx, f, indent=2)
    print(f"Saved class mapping to {CLASS_MAP_PATH}")

    # DataLoaders
    batch_size = 16
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=0)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False, num_workers=0)

    # Model architecture: EfficientNet-B0 with ImageNet pretrained backbone
    print("Loading pretrained EfficientNet-B0...")
    model = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.DEFAULT)

    # Freeze all feature backbone layers initially
    for param in model.features.parameters():
        param.requires_grad = False

    # Custom classification head matching backend ML service
    model.classifier = nn.Sequential(
        nn.Dropout(p=0.3),
        nn.Linear(1280, 512),
        nn.SiLU(),
        nn.Dropout(p=0.3),
        nn.Linear(512, num_classes)
    )
    model = model.to(device)

    criterion = nn.CrossEntropyLoss(label_smoothing=0.05)
    optimizer = torch.optim.AdamW(model.classifier.parameters(), lr=1e-3, weight_decay=1e-4)

    # Phase 1: Train classification head (6 epochs)
    print("\n--- Phase 1: Training Classification Head (6 epochs) ---")
    best_acc = 0.0
    best_weights = copy.deepcopy(model.state_dict())

    for epoch in range(1, 7):
        t0 = time.time()
        model.train()
        train_loss, train_correct, train_total = 0.0, 0, 0

        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()

            train_loss += loss.item() * images.size(0)
            _, preds = torch.max(outputs, 1)
            train_correct += (preds == labels).sum().item()
            train_total += labels.size(0)

        epoch_train_loss = train_loss / train_total
        epoch_train_acc = (train_correct / train_total) * 100.0

        # Validation
        model.eval()
        val_loss, val_correct, val_total = 0.0, 0, 0
        with torch.no_grad():
            for images, labels in val_loader:
                images, labels = images.to(device), labels.to(device)
                outputs = model(images)
                loss = criterion(outputs, labels)
                val_loss += loss.item() * images.size(0)
                _, preds = torch.max(outputs, 1)
                val_correct += (preds == labels).sum().item()
                val_total += labels.size(0)

        epoch_val_loss = val_loss / val_total
        epoch_val_acc = (val_correct / val_total) * 100.0
        dur = time.time() - t0

        print(f"Epoch {epoch:02d}/06 [{dur:.1f}s] - Train Loss: {epoch_train_loss:.4f}, Train Acc: {epoch_train_acc:.1f}% | Val Loss: {epoch_val_loss:.4f}, Val Acc: {epoch_val_acc:.1f}%")

        if epoch_val_acc >= best_acc:
            best_acc = epoch_val_acc
            best_weights = copy.deepcopy(model.state_dict())

    # Phase 2: Unfreeze top conv block (features[7] and features[8]) for fine-tuning
    print("\n--- Phase 2: Fine-Tuning Top Feature Blocks (4 epochs) ---")
    for param in model.features[7].parameters():
        param.requires_grad = True
    for param in model.features[8].parameters():
        param.requires_grad = True

    finetune_optimizer = torch.optim.AdamW([
        {'params': model.features[7].parameters(), 'lr': 1e-4},
        {'params': model.features[8].parameters(), 'lr': 1e-4},
        {'params': model.classifier.parameters(), 'lr': 3e-4}
    ], weight_decay=1e-4)

    for epoch in range(1, 5):
        t0 = time.time()
        model.train()
        train_loss, train_correct, train_total = 0.0, 0, 0

        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            finetune_optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            finetune_optimizer.step()

            train_loss += loss.item() * images.size(0)
            _, preds = torch.max(outputs, 1)
            train_correct += (preds == labels).sum().item()
            train_total += labels.size(0)

        epoch_train_loss = train_loss / train_total
        epoch_train_acc = (train_correct / train_total) * 100.0

        model.eval()
        val_loss, val_correct, val_total = 0.0, 0, 0
        with torch.no_grad():
            for images, labels in val_loader:
                images, labels = images.to(device), labels.to(device)
                outputs = model(images)
                loss = criterion(outputs, labels)
                val_loss += loss.item() * images.size(0)
                _, preds = torch.max(outputs, 1)
                val_correct += (preds == labels).sum().item()
                val_total += labels.size(0)

        epoch_val_loss = val_loss / val_total
        epoch_val_acc = (val_correct / val_total) * 100.0
        dur = time.time() - t0

        print(f"Fine-tune Epoch {epoch:02d}/04 [{dur:.1f}s] - Train Acc: {epoch_train_acc:.1f}% | Val Loss: {epoch_val_loss:.4f}, Val Acc: {epoch_val_acc:.1f}%")

        if epoch_val_acc >= best_acc:
            best_acc = epoch_val_acc
            best_weights = copy.deepcopy(model.state_dict())

    # Save FULL model checkpoint (features + classifier)
    print(f"\nSaving best model checkpoint (Val Accuracy: {best_acc:.2f}%) to {MODEL_OUT_PATH}...")
    checkpoint = {
        'model_state_dict': best_weights,
        'class_to_idx': class_to_idx,
        'num_classes': num_classes,
        'val_accuracy': best_acc,
        'architecture': 'efficientnet_b0',
        'version': 'econex_v2.0_etid'
    }
    torch.save(checkpoint, MODEL_OUT_PATH)
    print(f"✅ Successfully saved full model checkpoint! Total state_dict keys: {len(best_weights)}")

if __name__ == '__main__':
    main()
