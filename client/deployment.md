# 2 • Deploy the Storefront on Vercel

Complete **[server/deployment.md](../server/deployment.md)** first so you have your live Render or Railway API URL ready.

---

## A. Import & Deploy on Vercel (Zero File Edits Needed)

`client/vercel.json` automatically routes `/api/*` through `client/api/proxy.ts`, which reads your backend URL from Vercel's `API_ORIGIN` environment variable.

1. Sign in at [Vercel](https://vercel.com/) with GitHub and click **Add New → Project**.
2. Import `AzeuMark/melora-beauty`.
3. Configure build settings:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Install Command**: `npm ci`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add these **2 Environment Variables** in Vercel:
   - `VITE_API_BASE` = `/api`
   - `API_ORIGIN` = `https://YOUR-API-DOMAIN` *(your Render or Railway URL, **no trailing slash**)*
   *(Do not add `MONGODB_URI`, `SESSION_SECRET`, or admin credentials to Vercel.)*
5. Click **Deploy** and copy your production URL (e.g., `https://melora-beauty.vercel.app`, without a trailing slash).

## B. Sync `CLIENT_ORIGIN` on Your Backend

1. Return to Render or Railway → **Environment Variables**.
2. Set `CLIENT_ORIGIN` to your exact Vercel URL (`https://melora-beauty.vercel.app`).
3. Wait for the API to restart, then open your Vercel URL and test:
   - `/api/health` returns JSON `{"ok":true,"db":"ready"}`
   - Refreshing `/product/rose-letter-lipstick` works
   - Sign in opens the side panel and logs into `/admin`
   - Guest checkout, order confirmation, and `/track` work end-to-end

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Refreshing a page returns 404 | Confirm `client/vercel.json` is committed and **Root Directory** is `client`. |
| `/api/*` returns HTML instead of JSON | Put the `/api/:path*` rewrite first and verify `YOUR-API-DOMAIN` has no extra `/api`. |
| Login does not stick | Verify `CLIENT_ORIGIN` matches the exact Vercel `https://` origin and `SESSION_SECRET` is set. |
| `403` on checkout or login | Confirm `CLIENT_ORIGIN` has no trailing slash and redeploy the API after changing it. |
| Missing images | Ensure all files in `client/public/images/` are committed with exact lowercase filenames. |
