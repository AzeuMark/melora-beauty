# Easy Deployment Guide — MÉLORA Beauty

Deploy the entire full-stack app online in **under 15 minutes** using free tiers:
**MongoDB Atlas (Database)** → **Render or Railway (API)** → **Vercel (Storefront)**.

> Architecture: `Browser → Vercel (React + /api rewrite) → Render/Railway (Express API) → MongoDB Atlas`
> Keeping `/api` proxied through Vercel gives you a single origin so cookies and CSRF work smoothly everywhere.

---

## Step 1: Create a Free MongoDB Atlas Database (3 mins)

1. Sign up or log in at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register).
2. Click **Create** → choose the **Free (M0)** cluster → pick a nearby region (e.g., Singapore) → click **Create Deployment**.
3. Under **Security → Database Access**, create a database user (e.g. `melora_app`) with a strong password and **Read and write to any database** (or `readWrite` on `melora`).
4. Under **Security → Network Access**, add your server IP (or `0.0.0.0/0` if deploying on Render/Railway free tier without static egress IPs).
5. Click **Connect → Drivers → Node.js** and copy the URI. Insert your password and `/melora` before `?`:
   ```text
   mongodb+srv://melora_app:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/melora?retryWrites=true&w=majority
   ```
   *(URL-encode any special characters like `@`, `#`, `%` in the password.)*

---

## Step 2: Deploy the Backend API (5 mins)

### Option A: Render (Easiest — Free Tier + Included `render.yaml`)

1. Sign in at [Render](https://render.com/) with GitHub.
2. Click **New + → Blueprint** (or **New + → Web Service** and connect `AzeuMark/melora-beauty`).
   - If using **Web Service** manually, enter:
     - **Root Directory**: `server`
     - **Build Command**: `npm ci --include=dev && npm run build`
     - **Start Command**: `npm start`
     - **Health Check Path**: `/api/health`
3. Add these **Environment Variables**:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DB_MODE` | `atlas` |
| `MONGODB_URI` | Your Atlas URI from Step 1 |
| `SESSION_SECRET` | Random 64-char hex (generate via `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `CLIENT_ORIGIN` | Temporarily `https://example.com` (you will update this in Step 3 with your real Vercel URL) |
| `SEED_ON_START` | `true` (on first deploy so the 24 products & vouchers seed automatically) |
| `ADMIN_EMAIL` | Your admin username or email (e.g., `admin`) |
| `ADMIN_PASSWORD` | Your admin password (min 4 characters; use a strong password in production) |
| `CLOUDINARY_URL` | *(Optional)* Leave blank to store admin uploads directly in MongoDB |

4. Click **Deploy** and wait until the logs show `MÉLORA API listening`.
5. Copy your API URL (e.g. `https://melora-beauty-api.onrender.com`) and verify:
   - Open `https://YOUR-API-DOMAIN/api/health` → should return `{"ok":true,"db":"ready"}`.
6. *(Recommended after first boot)*: Remove `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and set `SEED_ON_START=false` (your admin account & seeded data remain safely stored in Atlas).
7. *(Optional — Keep Render Free Awake 24/7)*: Sign in at [UptimeRobot](https://uptimerobot.com/) (Free) → click **+ New Monitor** → choose **HTTP(s)** → set URL to `https://YOUR-API-DOMAIN/api/health` → set interval to **5 or 10 minutes** → **Create Monitor**. This prevents Render Free's 15-minute idle sleep.

### Option B: Railway

Same exact settings as above:
- **Root Directory**: `/server`
- **Build Command**: `npm ci --include=dev && npm run build`
- **Start Command**: `npm start`
- **Healthcheck Path**: `/api/health`
- Add the exact same Environment Variables table above, then click **Settings → Networking → Generate Domain**.

---

## Step 3: Deploy the Frontend Storefront on Vercel (2 mins)

> No code or `vercel.json` edits needed! The included [client/api/proxy.ts](./client/api/proxy.ts) reads `API_ORIGIN` directly from your Vercel Environment Variables.

1. Sign in at [Vercel](https://vercel.com/) with GitHub → click **Add New → Project** → import `AzeuMark/melora-beauty`.
2. Configure the project:
   - **Root Directory**: `client` *(click Edit and choose `client`)*
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add these **2 Environment Variables** in Vercel:

| Variable | Value |
| --- | --- |
| `VITE_API_BASE` | `/api` |
| `API_ORIGIN` | Your live Render or Railway URL (e.g. `https://melora-beauty-api.onrender.com`, **no trailing slash**) |

4. Click **Deploy** and copy your live Vercel URL (e.g., `https://melora-beauty.vercel.app`, **no trailing slash**).
5. **Final Link**: Go back to Render/Railway → **Environment Variables** → update `CLIENT_ORIGIN` to your exact Vercel URL (`https://melora-beauty.vercel.app`) and let the API restart.

> Whenever your backend URL changes later, just update `API_ORIGIN` in the Vercel Dashboard and click **Redeploy** — no git commit needed!

---

## Step 4: 30-Second Verification Checklist

Open your live Vercel URL in an incognito window and verify:
- [ ] `https://your-site.vercel.app/api/health` returns `{"ok":true,"db":"ready"}`
- [ ] Homepage loads all product photos, client stories, and Dark/Light toggle
- [ ] Refreshing `/shop` or `/product/rose-letter-lipstick` works (no 404)
- [ ] Clicking **Sign in** opens the side panel and logs into `/admin`
- [ ] Guest checkout with `PETAL50` completes and displays a printable receipt & order reference
- [ ] Tracking that order on `/track` shows live status updates

---

## Quick Troubleshooting

| Issue | Fix |
| --- | --- |
| `403` on login or checkout | Check that `CLIENT_ORIGIN` on Render/Railway matches your exact Vercel URL (`https://...`, no trailing `/`) and restart the API. |
| Refreshing `/shop` gives 404 | Confirm Vercel **Root Directory** is `client` and `client/vercel.json` is committed. |
| `/api/health` returns HTML instead of JSON | Make sure the `/api/:path*` rewrite is the **first** rule in `client/vercel.json` and points to your real API domain. |
| First request feels slow on Render Free | Render Free spins down after 15 minutes of inactivity; the first request wakes it up in ~20–30 seconds. |
| Atlas connection timeout | Check MongoDB Atlas → **Network Access** allows your hosting provider's IP and verify `MONGODB_URI` has the encoded password + `/melora`. |
