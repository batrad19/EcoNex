"""
EcoNex Sentinel — Multi-Model Training & Benchmark Suite
1. Trains and benchmarks 4 Geographical Risk Classifiers:
   - Logistic Regression
   - Random Forest Classifier
   - Gradient Boosting Classifier
   - XGBoost Classifier
2. Trains Visual Waste-Site Verification Detector:
   - EfficientNet transfer learning for e-waste vs general waste vs clean detection
Saves best model checkpoints and full evaluation reports.
"""
import os
import json
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
import xgboost as xgb
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, classification_report

import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms, models

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "datasets", "sentinel")
SAVED_MODELS_DIR = os.path.join(BASE_DIR, "saved_models")
EVAL_DIR = os.path.join(BASE_DIR, "evaluation")
os.makedirs(SAVED_MODELS_DIR, exist_ok=True)
os.makedirs(EVAL_DIR, exist_ok=True)

FEATURE_COLS = [
    "waste_sites_count",
    "total_waste_tonnage",
    "avg_dumpsite_acreage",
    "dist_to_authorized_recycler_km",
    "dist_to_collection_center_km",
    "dist_to_waterway_km",
    "transit_corridor_dist_km",
    "population_density",
    "is_industrial",
    "collection_frequency_per_week",
    "expected_complaints",
    "past_violations",
    "monsoon_vulnerability_index"
]

def train_geographical_models():
    print("=" * 70)
    print("   PART 1: TRAINING SUPERVISED GEOGRAPHICAL RISK MODEL   ")
    print("=" * 70)

    train_df = pd.read_csv(os.path.join(DATA_DIR, "train_geo.csv"))
    test_df = pd.read_csv(os.path.join(DATA_DIR, "test_geo.csv"))

    print(f"Loaded {len(train_df)} training units, {len(test_df)} spatial test units.")

    X_train = train_df[FEATURE_COLS].values
    y_train = train_df['risk_level'].values
    X_test = test_df[FEATURE_COLS].values
    y_test = test_df['risk_level'].values

    # Feature Scaling
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    candidate_models = {
        "LogisticRegression": LogisticRegression(max_iter=1000, class_weight='balanced', random_state=42),
        "RandomForest": RandomForestClassifier(n_estimators=150, max_depth=6, class_weight='balanced', random_state=42),
        "GradientBoosting": GradientBoostingClassifier(n_estimators=120, max_depth=4, learning_rate=0.08, random_state=42),
        "XGBoost": xgb.XGBClassifier(n_estimators=120, max_depth=4, learning_rate=0.08, eval_metric='mlogloss', random_state=42)
    }

    results = {}
    best_model_name = None
    best_f1 = -1.0
    best_model_obj = None

    for name, clf in candidate_models.items():
        print(f"\nTraining {name}...")
        clf.fit(X_train_scaled, y_train)
        y_pred = clf.predict(X_test_scaled)

        acc = accuracy_score(y_test, y_pred)
        macro_f1 = f1_score(y_test, y_pred, average='macro', zero_division=0)
        weighted_f1 = f1_score(y_test, y_pred, average='weighted', zero_division=0)
        prec = precision_score(y_test, y_pred, average='macro', zero_division=0)
        rec = recall_score(y_test, y_pred, average='macro', zero_division=0)
        cm = confusion_matrix(y_test, y_pred).tolist()

        print(f"  {name} Results: Accuracy={acc:.4f}, Macro-F1={macro_f1:.4f}, Weighted-F1={weighted_f1:.4f}")

        results[name] = {
            "accuracy": round(acc, 4),
            "macro_f1": round(macro_f1, 4),
            "weighted_f1": round(weighted_f1, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "confusion_matrix": cm
        }

        if macro_f1 > best_f1:
            best_f1 = macro_f1
            best_model_name = name
            best_model_obj = clf

    print(f"\n🏆 Champion Geographical Model: {best_model_name} (Macro-F1: {best_f1:.4f})")

    # Extract Feature Importances
    if hasattr(best_model_obj, "feature_importances_"):
        raw_importances = best_model_obj.feature_importances_
    elif hasattr(best_model_obj, "coef_"):
        raw_importances = np.mean(np.abs(best_model_obj.coef_), axis=0)
    else:
        raw_importances = np.ones(len(FEATURE_COLS)) / len(FEATURE_COLS)

    feature_importance_list = [
        {"feature": f, "importance": round(float(imp), 4)}
        for f, imp in sorted(zip(FEATURE_COLS, raw_importances), key=lambda x: x[1], reverse=True)
    ]
    print("\nTop 5 Contributing Risk Factors:")
    for fi in feature_importance_list[:5]:
        print(f"  • {fi['feature']:<32}: {fi['importance']:.4f}")

    # Save Champion Model Bundle
    GEO_MODEL_PATH = os.path.join(SAVED_MODELS_DIR, "sentinel_geo_risk_best.pkl")
    bundle = {
        "model": best_model_obj,
        "scaler": scaler,
        "feature_names": FEATURE_COLS,
        "champion_algorithm": best_model_name,
        "macro_f1": best_f1,
        "feature_importances": feature_importance_list,
        "risk_levels": {0: "LOW", 1: "MODERATE", 2: "HIGH", 3: "CRITICAL"},
        "version": "sentinel_geo_v1.0"
    }
    joblib.dump(bundle, GEO_MODEL_PATH)
    print(f"\nSaved champion geographical model to {GEO_MODEL_PATH}")

    # Save Evaluation Report JSON
    GEO_REPORT_PATH = os.path.join(EVAL_DIR, "sentinel_geo_evaluation.json")
    with open(GEO_REPORT_PATH, "w") as f:
        json.dump({
            "model_type": "Supervised Geographical Dumping Risk Classifier",
            "champion_model": best_model_name,
            "best_macro_f1": round(best_f1, 4),
            "feature_importances": feature_importance_list,
            "benchmarks": results
        }, f, indent=2)

    # Plot & Save Confusion Matrix
    y_champion_pred = best_model_obj.predict(X_test_scaled)
    cm_champ = confusion_matrix(y_test, y_champion_pred)
    plt.figure(figsize=(6, 5))
    plt.imshow(cm_champ, interpolation='nearest', cmap=plt.cm.Greens)
    plt.title(f'EcoNex Sentinel — {best_model_name} Confusion Matrix')
    plt.colorbar()
    tick_marks = np.arange(4)
    plt.xticks(tick_marks, ["Low", "Moderate", "High", "Critical"])
    plt.yticks(tick_marks, ["Low", "Moderate", "High", "Critical"])
    plt.xlabel('Predicted Risk')
    plt.ylabel('Verified True Risk')
    for i in range(4):
        for j in range(4):
            plt.text(j, i, format(cm_champ[i, j], 'd'), horizontalalignment="center",
                     color="white" if cm_champ[i, j] > cm_champ.max()/2 else "black")
    plt.tight_layout()
    CM_IMG_PATH = os.path.join(EVAL_DIR, "sentinel_geo_confusion_matrix.png")
    plt.savefig(CM_IMG_PATH, dpi=150)
    plt.close()
    print(f"Saved confusion matrix plot to {CM_IMG_PATH}")

def train_visual_verification_model():
    print("\n" + "=" * 70)
    print("   PART 2: TRAINING VISUAL WASTE-SITE VERIFICATION DETECTOR   ")
    print("=" * 70)

    VISUAL_DIR = os.path.join(DATA_DIR, "visual")
    train_dir = os.path.join(VISUAL_DIR, "train")
    val_dir = os.path.join(VISUAL_DIR, "val")
    test_dir = os.path.join(VISUAL_DIR, "test")

    device = torch.device("cpu")
    print(f"Training visual model on: {device}")

    train_transform = transforms.Compose([
        transforms.Resize(256),
        transforms.RandomResizedCrop(224, scale=(0.8, 1.0)),
        transforms.RandomHorizontalFlip(),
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

    train_ds = datasets.ImageFolder(train_dir, transform=train_transform)
    val_ds = datasets.ImageFolder(val_dir, transform=val_transform)
    test_ds = datasets.ImageFolder(test_dir, transform=val_transform)

    classes = train_ds.classes
    num_classes = len(classes)
    print(f"Classes ({num_classes}): {classes}")
    print(f"Train samples: {len(train_ds)}, Val: {len(val_ds)}, Test: {len(test_ds)}")

    # Save class mapping
    VISUAL_CLASSES_PATH = os.path.join(SAVED_MODELS_DIR, "sentinel_visual_classes.json")
    with open(VISUAL_CLASSES_PATH, "w") as f:
        json.dump(train_ds.class_to_idx, f, indent=2)

    train_loader = DataLoader(train_ds, batch_size=8, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=8, shuffle=False)
    test_loader = DataLoader(test_ds, batch_size=8, shuffle=False)

    # Transfer Learning with MobileNetV3 / EfficientNet
    model = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.DEFAULT)
    # Replace classifier
    in_features = model.classifier[0].in_features
    model.classifier = nn.Sequential(
        nn.Linear(in_features, 128),
        nn.Hardswish(),
        nn.Dropout(0.3),
        nn.Linear(128, num_classes)
    )
    model = model.to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3, weight_decay=1e-4)

    # Train for 5 epochs
    print("\nTraining visual verification network (5 epochs)...")
    for epoch in range(1, 6):
        model.train()
        train_loss, train_correct, total = 0.0, 0, 0
        for imgs, labels in train_loader:
            imgs, labels = imgs.to(device), labels.to(device)
            optimizer.zero_grad()
            outputs = model(imgs)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()
            train_loss += loss.item() * imgs.size(0)
            preds = torch.argmax(outputs, 1)
            train_correct += (preds == labels).sum().item()
            total += labels.size(0)

        train_acc = (train_correct / total) * 100.0 if total > 0 else 0
        print(f"  Epoch {epoch:02d}/05 - Train Loss: {train_loss/total:.4f}, Train Acc: {train_acc:.1f}%")

    # Evaluate on Test Split
    model.eval()
    y_true, y_pred = [], []
    with torch.no_grad():
        for imgs, labels in test_loader:
            imgs, labels = imgs.to(device), labels.to(device)
            outputs = model(imgs)
            preds = torch.argmax(outputs, 1)
            y_true.extend(labels.cpu().tolist())
            y_pred.extend(preds.cpu().tolist())

    vis_acc = accuracy_score(y_true, y_pred)
    vis_f1 = f1_score(y_true, y_pred, average='macro', zero_division=0)
    print(f"\nVisual Verification Test Results: Accuracy: {vis_acc*100:.2f}%, Macro-F1: {vis_f1:.4f}")

    # Save visual model
    VISUAL_MODEL_PATH = os.path.join(SAVED_MODELS_DIR, "sentinel_visual_detector.pth")
    torch.save({
        "model_state_dict": model.state_dict(),
        "class_to_idx": train_ds.class_to_idx,
        "classes": classes,
        "accuracy": vis_acc,
        "macro_f1": vis_f1,
        "architecture": "mobilenet_v3_small_transfer"
    }, VISUAL_MODEL_PATH)
    print(f"Saved visual verification model to {VISUAL_MODEL_PATH}")

    # Save report
    VISUAL_REPORT_PATH = os.path.join(EVAL_DIR, "sentinel_visual_evaluation.json")
    with open(VISUAL_REPORT_PATH, "w") as f:
        json.dump({
            "model_type": "Visual Waste-Site & E-Waste Dumping Detector",
            "accuracy": round(vis_acc, 4),
            "macro_f1": round(vis_f1, 4),
            "classes": classes,
            "architecture": "MobileNetV3-Small (Transfer Learning)"
        }, f, indent=2)

if __name__ == '__main__':
    train_geographical_models()
    train_visual_verification_model()
    print("\n✅ All Sentinel models successfully trained, benchmarked, and evaluated!")
