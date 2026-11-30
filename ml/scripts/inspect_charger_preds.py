import json
import torch
from torchvision import datasets, transforms, models

with open('ml/saved_models/class_to_idx.json') as f:
    class_to_idx = json.load(f)
idx_to_class = {v: k for k, v in class_to_idx.items()}

model = models.efficientnet_b0(weights=None)
model.classifier = torch.nn.Sequential(
    torch.nn.Dropout(p=0.3),
    torch.nn.Linear(1280, 512),
    torch.nn.SiLU(),
    torch.nn.Dropout(p=0.3),
    torch.nn.Linear(512, len(class_to_idx))
)
cp = torch.load('ml/saved_models/efficientnet_best.pth', map_location='cpu', weights_only=False)
model.load_state_dict(cp['model_state_dict'])
model.eval()

transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

from PIL import Image
import os

ch_dir = 'ml/datasets/test/charger_adapter'
if os.path.exists(ch_dir):
    for f in os.listdir(ch_dir):
        p = os.path.join(ch_dir, f)
        img = Image.open(p).convert('RGB')
        tensor = transform(img).unsqueeze(0)
        with torch.no_grad():
            out = model(tensor)
            probs = torch.softmax(out, dim=1)[0]
            topk = torch.topk(probs, 3)
            print(f"{f}:")
            for prob, idx in zip(topk.values, topk.indices):
                print(f"  {idx_to_class[idx.item()]}: {prob.item():.3f}")
