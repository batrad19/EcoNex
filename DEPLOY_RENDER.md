# Deploying EcoNex to Render (Step-by-Step Guide)

EcoNex is fully configured for Render with a single-click Blueprint (`render.yaml`).

---

## 🌟 Quickest Method: Render Blueprint (Infrastructure as Code)

1. **Push your code to GitHub / GitLab**:
   - Initialize git (if not already):
     ```bash
     git init
     git add .
     git commit -m "EcoNex production release"
     ```
   - Push to your GitHub repository.

2. **Open Render Dashboard**:
   - Go to [dashboard.render.com](https://dashboard.render.com)
   - Click **New +** → **Blueprint**
   - Connect your GitHub repository.

3. **Render will automatically detect `render.yaml` and provision 3 services**:
   - **`econex-db`**: Free Managed PostgreSQL Database
   - **`econex-backend`**: Python FastAPI Web Service (automatically runs database init & migrations)
   - **`econex-frontend`**: React Static Site (with SPA routing)

4. Click **Apply**. Render will build and deploy all 3 services!

---

## 🛠️ Manual Setup Method (If not using Blueprint)

If you prefer creating services manually in the Render dashboard:

### 1. Database (PostgreSQL)
- **New +** → **PostgreSQL**
- Name: `econex-db`
- Database: `kabadiwala_db`
- User: `kabadiwala`
- Region: `Singapore` (or closest to your location)
- Plan: `Free`
- Copy the **Internal Database URL** once created.

---

### 2. Backend Web Service (FastAPI)
- **New +** → **Web Service**
- Connect your GitHub repository
- **Root Directory**: `backend`
- **Runtime**: `Python`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `python init_db.py && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Plan**: `Free`
- **Environment Variables**:
  | Key | Value |
  |---|---|
  | `DATABASE_URL` | *Paste Internal Database URL from Step 1* |
  | `SECRET_KEY` | *Any random 32+ character string* |
  | `ALGORITHM` | `HS256` |
  | `UPLOAD_DIR` | `/tmp/uploads` |
  | `ML_MODELS_DIR` | `../ml/saved_models` |
  | `CONFIDENCE_THRESHOLD` | `0.70` |
  | `ACTIVE_MODEL` | `efficientnet` |
  | `DEBUG` | `false` |
- Click **Deploy Web Service**.
- Once deployed, copy your backend URL (e.g. `https://econex-backend.onrender.com`).

---

### 3. Frontend Static Site (React)
- **New +** → **Static Site**
- Connect your GitHub repository
- **Root Directory**: `frontend`
- **Build Command**: `npm install -g pnpm && pnpm install && pnpm build`
- **Publish Directory**: `dist`
- **Environment Variables**:
  | Key | Value |
  |---|---|
  | `VITE_API_URL` | `https://econex-backend.onrender.com` *(use your backend URL from Step 2)* |
- **Redirects / Rewrites**:
  - Add Rule:
    - **Type**: `Rewrite`
    - **Source**: `/*`
    - **Destination**: `/index.html`
- Click **Create Static Site**.

---

## 🔑 Default Login Credentials After Deploy

- **Admin Account**:
  - Email: `admin@kabadiwala.local`
  - Password: `Admin@123456`
- **Recycler Demo Accounts**:
  - Email: `green.recyclers@kabadiwala.local`
  - Password: `Demo@123456`
- **10 Verified Recyclers**: Automatically seeded across Bengaluru, Delhi, Mumbai, Hyderabad, and Noida!
- **407 Hotspot Areas**: Pre-loaded with genuine XGBoost predictions in Sentinel!
