# MÉLORA Beauty • Start Here

Welcome to **MÉLORA Beauty** — a full-stack React, TypeScript, Express, and MongoDB cosmetics storefront and admin workspace.

## 1. Run Locally in Two Commands

Make sure [Node.js LTS (20.19+)](https://nodejs.org/) is installed, then open a terminal in this folder and run:

```sh
npm run setup
npm run dev
```

- **Storefront**: http://localhost:5173
- **API Health**: http://localhost:5173/api/health
- **Local Admin Access** (in default `DB_MODE=memory`):
  - **Username**: `admin`
  - **Password**: `admin`

Click **Sign in** in the top-right corner of the navbar to open the slide-over login/register panel.

> The first run downloads the local in-memory MongoDB binary automatically. Data resets when you stop the dev server (`Ctrl+C`). For persistent records, connect MongoDB Atlas as shown in [DEPLOYMENT.md](./DEPLOYMENT.md).

## 2. Run Verification & Tests

```sh
npm run verify      # Seed JSON, SKU uniqueness & 40 image checks
npm test            # Server (20) + Client (5) unit & integration tests
npm run build       # TypeScript typecheck, ESLint & production builds
npm run test:e2e    # Playwright end-to-end + Light/Dark axe accessibility checks
```

## 3. Deploy Online (Free Tier Friendly)

Ready to share a live link? Follow the simple 3-step guide in **[DEPLOYMENT.md](./DEPLOYMENT.md)**:
1. Create a free **MongoDB Atlas** database.
2. Deploy `server/` on **Render** (using `render.yaml`) or **Railway**.
3. Deploy `client/` on **Vercel** (using `client/vercel.json`).

## Offline Reference Preview

You can also open [PREVIEW.html](./PREVIEW.html) directly in any browser for the standalone offline catalog reference.
