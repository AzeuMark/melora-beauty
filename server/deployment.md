# 1 • Deploy the Backend API (MongoDB Atlas + Render or Railway)

For the full 3-step walkthrough (Database + API + Vercel), see the root **[DEPLOYMENT.md](../DEPLOYMENT.md)**.

---

## A. Create the Database (MongoDB Atlas Free M0)

1. Sign in at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and create a free **M0** cluster in a nearby region.
2. Under **Security → Database Access**, create a database user (e.g., `melora_app`) with `readWrite` access to the `melora` database.
3. Under **Security → Network Access**, allow your local IP (and hosting provider egress IP or `0.0.0.0/0` for dynamic free-tier hosts).
4. Click **Connect → Drivers → Node.js**, copy the connection string, insert your URL-encoded password, and append `/melora` before `?`:
   ```text
   mongodb+srv://melora_app:ENCODED_PASSWORD@YOUR_CLUSTER.mongodb.net/melora?retryWrites=true&w=majority
   ```

> **Optional persistent local dev**: Put `DB_MODE=atlas` and `MONGODB_URI=...` in `server/.env`, then run `npm run dev` from the root.

---

## B. Deploy `server/` on Render (Recommended Free Tier) or Railway

A ready-to-use **[render.yaml](../render.yaml)** blueprint is included at the repository root.

### Build & Run Settings

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Node Version | `20.19+` (LTS) |

### Environment Variables

Generate a secure `SESSION_SECRET` locally:
```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DB_MODE` | `atlas` |
| `MONGODB_URI` | Atlas connection string from Part A |
| `SESSION_SECRET` | 64-character random hex string |
| `CLIENT_ORIGIN` | Your exact Vercel URL without a trailing slash (e.g. `https://melora-beauty.vercel.app`) |
| `SEED_ON_START` | `true` for the first deploy, then switch to `false` |
| `ADMIN_EMAIL` | Initial admin username or email (e.g., `admin`) — remove after first deploy |
| `ADMIN_PASSWORD` | Initial admin password (min 4 chars; use a strong password online) — remove after first deploy |
| `CLOUDINARY_URL` | *(Optional)* `cloudinary://API_KEY:API_SECRET@CLOUD_NAME` — leave unset to store uploads in MongoDB |

---

## C. Verify API Health

1. Open `https://YOUR-API-DOMAIN/api/health` → expect `{"ok":true,"db":"ready"}`.
2. Open `https://YOUR-API-DOMAIN/api/products?limit=1` → expect `meta.total: 24`.
3. Remove `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the hosting dashboard and set `SEED_ON_START=false`.
4. *(Optional — Keep Render Free Awake)*: Add a free HTTP(s) monitor on [UptimeRobot](https://uptimerobot.com/) pinging `https://YOUR-API-DOMAIN/api/health` every **5–10 minutes** so Render Free stays warm without 15-minute idle sleep.
5. Continue with **[client/deployment.md](../client/deployment.md)** to publish the storefront on Vercel, then come back to set `CLIENT_ORIGIN` to your live Vercel URL.

---

## Troubleshooting

- **Atlas connection timeout**: Verify Network Access IP rules, cluster status, and URL-encoded password in `MONGODB_URI`.
- **Build fails**: Confirm **Root Directory** is `server` and `npm ci --include=dev && npm run build` is used so TypeScript is installed during build.
- **Health check fails**: Confirm the platform provides `PORT` automatically and `/api/health` is configured.
