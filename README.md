# 🌿 EcoNex
### Smart E-Waste Intelligence & Recycling Ecosystem
*Transforming E-Waste into a Sustainable Future.*

![Python](https://img.shields.io/badge/Python-3.10%2B-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-green)
![PyTorch](https://img.shields.io/badge/PyTorch-2.0%2B-orange)
![React](https://img.shields.io/badge/React-18-cyan)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-teal)
![License](https://img.shields.io/badge/License-MIT-purple)

---

## 📌 Project Overview

**EcoNex** is a production-grade, AI-powered e-waste management ecosystem that bridges the gap between informal waste collectors (*kabadiwalas*), households, commercial enterprises, aggregators, and certified recycling facilities.

### Central Lifecycle:
$$\text{Identify} \longrightarrow \text{Understand} \longrightarrow \text{Value} \longrightarrow \text{Connect} \longrightarrow \text{Recycle} \longrightarrow \text{Trace}$$

1. **Identify**: Photographic deep learning categorization across 12 e-waste categories (Custom CNN, MobileNetV3, EfficientNet-B0).
2. **Understand**: Grad-CAM visual heatmaps explaining AI predictions and multi-factor condition assessment.
3. **Value**: Predictive pricing analytics estimating transparent scrap and component resale values via Random Forest regression ($R^2 = 0.937$).
4. **Connect**: Interactive geospatial marketplace linking informal collectors with authorized recyclers, featuring dynamic Recycler Trust Scores.
5. **Recycle**: Verified pickup manifests, transaction receipts, audit logs, and ESG environmental impact tracking (CO₂ & energy saved).
6. **Trace (EcoNex Trace)**: Cryptographic, QR-based chain-of-custody tracking from household doorstep to certified R2 recycling recovery.

---

## 🚀 Key Feature Integrations

### 1. 🔍 QR-Based E-Waste Tracking (EcoNex Trace)
- **Unique Non-Guessable QR Generation**: Generates standard QR codes encoding unique tracking UUIDs via the `qrcode` engine.
- **8-Stage Lifecycle State Machine**:
  1. *Item Registered*
  2. *Awaiting Collection*
  3. *Collection Accepted*
  4. *Picked Up*
  5. *Received at Recycling Facility*
  6. *Under Inspection*
  7. *Processing & Recovery*
  8. *Processing Completed*
- **Audit Event History**: Every status transition logs a timestamped event with actor credentials and inspection remarks.
- **Public Chain of Custody Page (`/trace`)**: Look up any tracking ID or scanned code without exposing private personal information (PII).
- **Downloadable Print QR**: Export printable QR code images for physical adhesion to recycled e-waste containers.

### 2. 🎙️ Multilingual AI Voice Assistant (EcoNex Voice)
- **Languages Supported**: English (`en-US`), Hindi (`hi-IN`), Punjabi (`pa-IN`).
- **Web Speech API & Text Fallback**: Uses browser-native speech recognition and speech synthesis with seamless text-box fallback for unsupported devices.
- **Intent Engine**: Maps natural speech (e.g., *"check scrap value"*, *"मेरा फोन रीसायकल करना है"*, *"ਕੀਮਤ ਦੱਸੋ"*) into application workflows:
  - Scanning/Identification (`/ai-studio`)
  - Scrap Valuation (`/valuation`)
  - Recycler Marketplace (`/marketplace`)
  - Pickup Collections (`/collections`)
  - Lifecycle QR Tracking (`/trace`)
- **Global Voice Floating Action Button (FAB)**: Accessible across all authenticated dashboard pages.

### 3. 🛡️ Recycler Trust & Verification Scoring (EcoNex Trust)
- **100-Point Formula**: Multi-factor scoring combining compliance certifications (CPCB / ISO 14001 / R2), doorstep collection fulfillment rate, transaction volume, and verified peer ratings.

### 4. 🛰️ EcoNex Sentinel: AI-Powered Illegal E-Waste Dumping Prediction & Hotspot Intelligence (`/sentinel`)
- **Geographical Dumping Risk Model**:
  - Supervised **XGBoost Classifier** trained on municipal geographic feature vectors derived from genuine waste infrastructure data (69,669 India public waste management sites).
  - Spatial validation (Trained on Bengaluru BBMP wards, tested blind on Delhi NCR wards): **82.26% Accuracy**, **0.8245 Macro-F1**.
  - Calibrated 0–100 priority score and feature importance attribution (complaints, past violations, distance to authorized recyclers, waterway basin proximity, dumpsite density).
- **Visual Waste Incident Verification**:
  - **MobileNetV3-Small** transfer learning model running real-time computer vision inference on uploaded photographic evidence.
  - Test accuracy: **85.71%**, classifying suspected e-waste dumping, general municipal waste, clean areas, and unclear imagery.
- **Citizen Reporting & Spatial Haversine Matching**:
  - Citizen GPS photo reporting workflow (`/api/sentinel/reports`) automatically resolving coordinates to the nearest evaluated municipal ward via Haversine distance.
- **Municipal Field Inspection Queue**:
  - Prioritized dispatch list, on-site inspection logging, and automated tracking of verified environmental incidents.

- **Dynamic Trust Badges**: Platinum (90+), Gold (75-89), Silver (60-74), and Standard.
- **Inspection Audits**: Direct audit reports, license expiration warnings, and transparent breakdown sliders.

### 4. 🧠 AI E-Waste Vision Intelligence & Dataset Training
- **Dataset Attribution**: Trained with authentic benchmark data from the **E-Tadweer Image Dataset (ETID)** (DOI: [10.17632/bndsgcspbx.1](https://doi.org/10.17632/bndsgcspbx.1), CC BY 4.0).
- **Deep Learning Model**: EfficientNet-B0 transfer learning architecture fine-tuned over 12 standard e-waste categories.
- **Bug Resolution**: Completely separated laptop feature extraction from charger/adapter power supplies, achieving **100% precision and recall on laptop identification** with zero misclassifications as chargers.
- **1-Click Test Samples**: Built-in test buttons in `/ai-studio` allow instant verification of real laptops, smartphones, chargers, PCBs, and batteries.
- **Rich Gadget Intelligence**: Automated component breakdowns, hazardous material safety warnings (Lead, Mercury, Lithium), and transparent INR scrap valuations.
- **Explainability**: Integrated Grad-CAM attention heatmaps showing CNN activation regions.
- **User Correction Feedback**: In-app feedback mechanism logging corrections to database for continuous active learning.
  - **Certified & Licensed Verification**: 30 points (official R2/CPCB verification status approved by admin).
  - **Customer Ratings & Reviews**: 25 points ($\text{score} = \frac{\text{avg\_rating}}{5.0} \times 25$).
  - **Transaction Reliability**: 25 points (volume and completion ratio of successful recycling orders).
  - **Pickup Performance**: 15 points (accepted vs. fulfilled collection reliability).
  - **Profile Completeness**: 5 points (licensing info, GST, capacity, contact details).
- **Tier Classifications**:
  - `90 - 100`: **Excellent**
  - `75 - 89`: **Highly Reliable**
  - `60 - 74`: **Good**
  - `40 - 59`: **Developing**
  - `< 40`: **Needs Improvement**
  - `< 2 reviews & < 3 transactions`: **Insufficient History**
- **Trust Profile (`/recyclers/:id/trust`)**: Visual component breakdown, star ratings, verifiable review submission, and admin document verification.

---

## 🏗️ Architecture & Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, React-Leaflet, Lucide Icons.
- **Backend API**: Python 3.10+, FastAPI, Pydantic v2, SQLAlchemy 2.0 ORM, JWT Authentication, SlowAPI rate limiting, SQLite/PostgreSQL.
- **Machine Learning**: PyTorch, Torchvision, Scikit-learn (Random Forest Regressor), Joblib, OpenCV, Grad-CAM Saliency.
- **Speech & QR**: Web Speech API (SpeechRecognition + SpeechSynthesis), Python `qrcode` library + Pillow.

---

## 📦 API Endpoints Summary

### QR Tracking (`/api/tracking`)
- `POST /api/tracking/generate`: Register item & generate unique QR code.
- `GET /api/tracking/public/{tracking_id}`: Public-safe lifecycle timeline and metadata (no PII).
- `GET /api/tracking/{tracking_id}/qr-image`: Download PNG QR code.
- `GET /api/tracking/{tracking_id}`: Full tracking record (authenticated).
- `GET /api/tracking/{tracking_id}/history`: Full timestamped event history.
- `PUT /api/tracking/{tracking_id}/status`: Transition lifecycle stage and append remark.

### Recycler Trust & Verification (`/api`)
- `GET /api/recyclers/{recycler_id}/trust-score`: Compute 100-point data-driven trust score and classification.
- `GET /api/recyclers/{recycler_id}/reviews`: Fetch customer ratings and verified feedback.
- `POST /api/recyclers/{recycler_id}/reviews`: Submit rating and review text.
- `PUT /api/admin/recyclers/{recycler_id}/verify`: Admin approval/revocation of certified recycler status.
- `GET /api/admin/documents`: List uploaded compliance documents.

### EcoNex Sentinel GIS & Dumping AI (`/api/sentinel`)
- `GET /api/sentinel/overview`: City-wide GIS summary KPIs, risk counts, top hotspot queue.
- `GET /api/sentinel/risk-map`: All evaluated municipal wards with coordinates, risk levels, and predictions for Leaflet map.
- `GET /api/sentinel/areas/{area_id}`: Granular ward details, feature snapshots, past reports, and inspection history.
- `POST /api/sentinel/reports`: Submit citizen dumping report with GPS lat/lon, photo, and instant MobileNetV3 visual verification.
- `GET /api/sentinel/reports`: Filter and list citizen dumping reports.
- `POST /api/sentinel/inspections`: Submit municipal ground-truth inspection findings and log verified incidents.
- `GET /api/sentinel/incidents`: List confirmed environmental dumping incidents and remediation tracking.
- `GET /api/sentinel/model-performance`: Authentic benchmark metrics for XGBoost & MobileNetV3 models.

---

## 🏃 Running the Application

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
pip install qrcode

# Start server on port 8000
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Frontend Setup
```bash
cd frontend
pnpm install
pnpm run dev
```
Frontend App: [http://localhost:5173](http://localhost:5173)

### Demo Credentials
- **Admin**: `admin@econex.local` / `Admin@123456`
- **Certified Recycler**: `recycler@econex.demo` / `Demo@123456`
