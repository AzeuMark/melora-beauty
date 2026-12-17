# 2 • Deploy the Storefront on Vercel

Complete **[server/deployment.md](../server/deployment.md)** first so you have your live Render or Railway API URL ready.

---

## A. Point the API Rewrite to Your Backend

1. Open `client/vercel.json` and replace `YOUR-API-DOMAIN` with your live API host (no trailing slash):
   ```json
   {
     "$schema": "https://openapi.vercel.sh/vercel.json",
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://YOUR-API-DOMAIN/api/:path*"
       },
       {
         "source": "/(.*)",
         "destination": "/index.html"
       }
     ]
   }
   ```
2. Keep the `/api/:path*` rewrite **first** so API calls reach your backend while deep-link page reloads (`/shop`, `/product/...`, `/admin`) serve `index.html`.
3. Commit and push to GitHub:
   ```sh
   git add client/vercel.json
   git commit -m "Configure production API rewrite"
   git push
   ```

---

## B. Import & Deploy on Vercel

1. Sign in at [Vercel](https://vercel.com/) with GitHub and click **Add New → Project**.
2. Import `AzeuMark/melora-beauty`.
3. Configure build settings:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Install Command**: `npm ci`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add 1 Environment Variable:
   - `VITE_API_BASE` = `/api`
   *(Do not add `MONGODB_URI`, `SESSION_SECRET`, or admin credentials to Vercel.)*
5. Click **Deploy** and copy your production URL (e.g., `https://melora-beauty.vercel.app`, without a trailing slash).

---

## C. Sync `CLIENT_ORIGIN` on Your Backend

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
