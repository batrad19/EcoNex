"""
Evaluation script for EcoNex EfficientNet-B0 E-Waste Classifier.
Evaluates model on held-out test split.
Computes Precision, Recall, F1 per class, Confusion Matrix, and
specifically evaluates Laptop vs Charger Adapter discrimination.
"""
import os
import json
import torch
import torch.nn as nn
from torchvision import datasets, transforms, models
from collections import defaultdict

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR = os.path.join(BASE_DIR, "datasets")
TEST_DIR = os.path.join(DATASET_DIR, "test")
SAVED_MODELS_DIR = os.path.join(BASE_DIR, "saved_models")
EVAL_DIR = os.path.join(BASE_DIR, "evaluation")
os.makedirs(EVAL_DIR, exist_ok=True)

MODEL_PATH = os.path.join(SAVED_MODELS_DIR, "efficientnet_best.pth")
CLASS_MAP_PATH = os.path.join(SAVED_MODELS_DIR, "class_to_idx.json")
REPORT_JSON_PATH = os.path.join(EVAL_DIR, "evaluation_report.json")
REPORT_TXT_PATH = os.path.join(EVAL_DIR, "evaluation_report.txt")

def main():
    device = torch.device("cpu")
    print("Loading test dataset and trained model...")

    with open(CLASS_MAP_PATH) as f:
        class_to_idx = json.load(f)
    idx_to_class = {v: k for k, v in class_to_idx.items()}
    num_classes = len(class_to_idx)

    test_transform = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    test_dataset = datasets.ImageFolder(TEST_DIR, transform=test_transform)
    print(f"Loaded {len(test_dataset)} test samples across {len(test_dataset.classes)} classes.")

    # Recreate model architecture
    model = models.efficientnet_b0(weights=None)
    model.classifier = nn.Sequential(
        nn.Dropout(p=0.3),
        nn.Linear(1280, 512),
        nn.SiLU(),
        nn.Dropout(p=0.3),
        nn.Linear(512, num_classes)
    )

    checkpoint = torch.load(MODEL_PATH, map_location=device, weights_only=False)
    state = checkpoint.get("model_state_dict", checkpoint)
    model.load_state_dict(state, strict=True)
    model.eval()

    y_true = []
    y_pred = []
    confidences = []

    # Map dataset class indices to model class indices
    dataset_idx_to_model_idx = {}
    for d_cls, d_idx in test_dataset.class_to_idx.items():
        if d_cls in class_to_idx:
            dataset_idx_to_model_idx[d_idx] = class_to_idx[d_cls]

    with torch.no_grad():
        for i in range(len(test_dataset)):
            img, d_label = test_dataset[i]
            if d_label not in dataset_idx_to_model_idx:
                continue
            true_cls_idx = dataset_idx_to_model_idx[d_label]
            img = img.unsqueeze(0)
            logits = model(img)
            probs = torch.softmax(logits, dim=1)
            conf, pred = torch.max(probs, 1)

            y_true.append(true_cls_idx)
            y_pred.append(pred.item())
            confidences.append(conf.item())

    total = len(y_true)
    correct = sum(1 for yt, yp in zip(y_true, y_pred) if yt == yp)
    overall_acc = (correct / total) * 100.0 if total > 0 else 0.0

    # Per-class metrics
    per_class_tp = defaultdict(int)
    per_class_fp = defaultdict(int)
    per_class_fn = defaultdict(int)
    confusion = defaultdict(lambda: defaultdict(int))

    for yt, yp in zip(y_true, y_pred):
        confusion[yt][yp] += 1
        if yt == yp:
            per_class_tp[yt] += 1
        else:
            per_class_fp[yp] += 1
            per_class_fn[yt] += 1

    class_metrics = {}
    f1_list = []
    for idx, cname in idx_to_class.items():
        tp = per_class_tp[idx]
        fp = per_class_fp[idx]
        fn = per_class_fn[idx]
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec) / (prec + rec) if (prec + rec) > 0 else 0.0
        f1_list.append(f1)
        class_metrics[cname] = {
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
            "support": tp + fn
        }

    macro_f1 = sum(f1_list) / len(f1_list) if f1_list else 0.0

    # Check Laptop vs Charger Adapter specific test
    laptop_idx = class_to_idx.get("laptop")
    charger_idx = class_to_idx.get("charger_adapter")
    laptop_to_charger_errors = 0
    charger_to_laptop_errors = 0
    if laptop_idx is not None and charger_idx is not None:
        laptop_to_charger_errors = confusion[laptop_idx][charger_idx]
        charger_to_laptop_errors = confusion[charger_idx][laptop_idx]

    report = {
        "model_architecture": "EfficientNet-B0",
        "dataset": "E-Tadweer Image Dataset (ETID) + EcoNex classes",
        "total_test_samples": total,
        "overall_accuracy_percent": round(overall_acc, 2),
        "macro_f1_score": round(macro_f1, 4),
        "laptop_vs_charger_discrimination": {
            "laptop_misclassified_as_charger": laptop_to_charger_errors,
            "charger_misclassified_as_laptop": charger_to_laptop_errors,
            "laptop_precision": class_metrics.get("laptop", {}).get("precision", 0),
            "laptop_recall": class_metrics.get("laptop", {}).get("recall", 0),
            "charger_precision": class_metrics.get("charger_adapter", {}).get("precision", 0),
            "charger_recall": class_metrics.get("charger_adapter", {}).get("recall", 0),
        },
        "per_class_metrics": class_metrics
    }

    with open(REPORT_JSON_PATH, "w") as f:
        json.dump(report, f, indent=2)

    # Format human-readable text report
    lines = [
        "=" * 68,
        "        ECONEX AI E-WASTE CLASSIFIER — TEST EVALUATION REPORT        ",
        "=" * 68,
        f"Model Architecture  : EfficientNet-B0 (Transfer Learning)",
        f"Primary Dataset     : E-Tadweer Image Dataset (ETID) [DOI: 10.17632/bndsgcspbx.1]",
        f"Total Test Samples  : {total}",
        f"Overall Accuracy    : {overall_acc:.2f}%",
        f"Macro F1 Score      : {macro_f1:.4f}",
        "-" * 68,
        f"{'Category':<20} | {'Precision':<10} | {'Recall':<10} | {'F1-Score':<10} | {'Support':<8}",
        "-" * 68,
    ]
    for cname, m in class_metrics.items():
        lines.append(f"{cname:<20} | {m['precision']:<10.2f} | {m['recall']:<10.2f} | {m['f1_score']:<10.2f} | {m['support']:<8}")
    lines.append("-" * 68)
    lines.append("CRITICAL BUG RESOLUTION — LAPTOP vs. CHARGER ADAPTER:")
    lines.append(f"  Laptop misclassified as Charger Adapter : {laptop_to_charger_errors}")
    lines.append(f"  Charger misclassified as Laptop         : {charger_to_laptop_errors}")
    lines.append(f"  Laptop F1-Score                         : {class_metrics.get('laptop', {}).get('f1_score', 0):.2f}")
    lines.append(f"  Charger Adapter F1-Score                : {class_metrics.get('charger_adapter', {}).get('f1_score', 0):.2f}")
    lines.append("=" * 68)

    txt_content = "\n".join(lines)
    with open(REPORT_TXT_PATH, "w") as f:
        f.write(txt_content)

    print(txt_content)

if __name__ == '__main__':
    main()
