# MÉLORA Beauty
*Your Beauty, Softly Elevated.*

A full-stack MERN + strict TypeScript cosmetics storefront and admin workspace built around a 24-item curated assortment, Soft Luxury Light & Obsidian Dark glassmorphism, side-panel authentication, transactional checkout, live order tracking, and a complete store management dashboard.

Repository: https://github.com/AzeuMark/melora-beauty

---

## Highlights

- **Soft Luxury Light & Obsidian Dark Themes**: Seamless theme toggle (`ThemeToggle`) with frosted glassmorphism, locally bundled **Cormorant Garamond** & **DM Sans** fonts, and WCAG-verified contrast in both modes.
- **Editorial Storefront**: Auto-playing hero banner, category & product carousels with inner card photo sliders, Client Stories showcase, live search with suggestions, URL-synced filters, Quick View modal, Favorites, and side-by-side Compare.
- **Side-Panel Authentication**: Clean right-side slide-over drawer (`Sign in` / `Create account`) with 4-character minimum passwords, Argon2id hashing, and opaque HTTP-only MongoDB sessions.
- **Transactional Checkout & Tracking**: Live server-verified peso quotes (`PETAL50`, `GLOW10`, free shipping at ₱1,500+, or free pickup), atomic stock updates, idempotent submissions, printable receipts, and live milestone tracking (`/track`).
- **Admin Workspace (`/admin`)**: Revenue & status analytics with Recharts, structured tables for Orders, Products, Categories, SKU Inventory, Vouchers, Store Content, Inquiries, Review Moderation, and Audit History.

---

## Quick Local Start

Requires **Node.js 20.19+** (LTS). Run from the repository root:

```sh
npm run setup
npm run dev
```

- **Storefront**: `http://localhost:5173`
- **API health (via Vite proxy)**: `http://localhost:5173/api/health`
- **Local Admin Login (`DB_MODE=memory`)**:
  - **Username**: `admin`
  - **Password**: `admin`

> Note: In local `DB_MODE=memory`, an in-memory MongoDB replica set starts automatically and resets on shutdown. For persistent data or hosting, follow [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run setup` | Checks Node LTS, installs `server/` and `client/` packages, creates missing `.env` files with a random `SESSION_SECRET`, and verifies seeds & images |
| `npm run dev` | Starts the Express API (`127.0.0.1:4000`) and Vite storefront (`localhost:5173`) together |
| `npm run build` | Runs TypeScript `typecheck`, ESLint, and production builds for both `server/` and `client/` |
| `npm test` | Runs server Vitest unit & integration tests (20 tests) and client Vitest component tests (5 tests) |
| `npm run test:e2e` | Launches isolated services and runs Playwright E2E + axe accessibility checks (Light & Dark modes, mobile overflow) |
| `npm run verify` | Verifies 24 products, 49 SKUs, 5 categories, 2 vouchers, 40 credited JPG images, and footer credit |
| `npm run seed` | Runs idempotent seed check against the configured database |
| `npm run admin` | Interactive CLI for creating or resetting the administrator account on MongoDB Atlas |

---

## Easy 3-Step Deployment

Follow the complete step-by-step hosting guide in **[DEPLOYMENT.md](./DEPLOYMENT.md)** (Free tiers supported):

1. **Database**: MongoDB Atlas M0 cluster (`melora` database) — see [server/deployment.md](./server/deployment.md)
2. **Backend API**: Render (using included `render.yaml`) or Railway — see [server/deployment.md](./server/deployment.md)
3. **Frontend**: Vercel (using `client/vercel.json`) — see [client/deployment.md](./client/deployment.md)

---

## Project Structure

| Path | Contents |
| --- | --- |
| `client/` | React 19 + Vite + Tailwind CSS v4 storefront, AuthDrawer, Checkout, Account & Admin Workspace |
| `client/public/images/` | Bundled product, banner, category, showcase, client story, and brand logo assets |
| `server/` | Express + Mongoose + TypeScript API, Argon2id auth, transactional orders, sharp image uploads & tests |
| `server/seeds/` | Seed JSON arrays (`categories.json`, `products.json`, `vouchers.json`) |
| `scripts/` | Cross-platform orchestration (`setup.mjs`, `dev.mjs`, `verify.mjs`, `run-all.mjs`, `e2e.mjs`) |
| `render.yaml` | One-click Render Web Service blueprint for `server/` |
| `DEPLOYMENT.md` | Fast end-to-end deployment guide (Atlas + Render/Railway + Vercel) |
| `design-system.md` | Light & Obsidian Dark color tokens, typography, and component rules |
| `development-checklist.md` | Full implementation log and verification history |
| `resources/` | Copy reference, image attribution register, and testing guide |

---

Made with ♡ by **Jen B. Opeso and Groupmates** · © 2026 MÉLORA Beauty. All rights reserved.
