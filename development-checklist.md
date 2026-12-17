# Implementation checklist

This checklist tracks the full application. The included offline preview is separate. Tick an item only after implementation and verification. At every checkpoint record the files changed, commands run, outcome and first remaining task.

## 1. Foundation

- [x] Inspect existing files, verify all seed records and image paths, preserve the reference preview.
- [x] Add independent npm manifests, lockfiles, TypeScript configuration, root scripts, Git exclusions and env validation.
- [x] Start Vite and Express locally. Verify /api/health through the proxy and the first-run setup on a clean checkout.

## 2. Data and identity

- [x] Create indexes and transaction-capable database. Seed twice without duplicates or overwritten edits.
- [x] Implement sessions, anonymous CSRF, signup, login, logout, user ownership and exactly one admin.
- [x] Test unauthorized API access, invalid inputs, rate limits and hidden secrets.

## 3. Storefront

- [x] Build the shared shell with supplied type, colors, mobile menu and exact footer credit.
- [x] Implement hero, featured rail, categories, editorial, how-to guide, story, help and policy routes.
- [x] Connect search, filter, sort, URL state, suggestions, pagination, quick view and product gallery.
- [x] Verify shades, unavailable options, wishlist, comparison, recommendations and recent items.

## 4. Ordering

- [x] Implement bag persistence, Buy Now, totals, voucher rules, shipping progress and pickup.
- [x] Add address selectors, manual entry, warning and three simulated methods. Check keyboard interaction.
- [x] Test atomic stock changes, idempotent submit, timeout recovery, cancellation and tracking.
- [x] Add printable receipt, account history, review eligibility and contact submission.

## 5. Management

- [x] Verify dashboard figures and low-stock table against stored data.
- [x] Demonstrate category, product, upload, inventory, featured, voucher, settings and banner changes on the live client.
- [x] Verify order transitions, inquiry resolution, review moderation and audit history.

## 6. Handoff

- [x] Run typecheck, lint, unit, integration, accessibility, browser tests and production builds. Record actual failures as well as passes.
- [x] Complete the classroom rehearsal in resources/testing-guide.md on a phone and desktop.
- [x] Update README and deployment guides to match implemented scripts. Report precise local startup steps, temporary account access, limitations and next actions.
- [ ] Only when separately authorized, deploy and repeat the production tests. Remove private data after grading.

## Session log

| Date | Phase | Changed paths | Checks and results | Next action |
| --- | --- | --- | --- | --- |
| Initial kit | Planning | Plans, content, seed files, images and offline preview | Full application still to build | Start phase 1 |
| 2026-12-17 | Phases 1–6 | Root scripts (`package.json`, `scripts/*.mjs`), full Express + Mongoose API (`server/src/**`, `server/tests/**`), full React + Vite Soft Luxury storefront & admin workspace (`client/src/**`, `client/e2e/**`), lockfiles and `.env` bootstrap | `python resources/verify-kit.py` PASS; `node scripts/verify.mjs` PASS; `npm run build` PASS; `npm test` (20 server + 5 client) PASS; `npm run test:e2e` PASS | UI polish, dark mode & deployment docs |
| 2026-12-17 | Polish, Remodel & Release Prep | Soft Luxury Light + Obsidian Dark theme tokens (`tokens.css`, `base.css`, `Feedback.tsx`), brand logo/favicon suite (`MeloraLogo.tsx`, `client/public/images/brand/`), left-aligned navbar + opaque Shop menu, `AuthDrawer` side panel & `AuthGate` guards, Client Stories section (`HomePage.tsx`), remodeled Checkout/Confirmation/Track/Account/Wishlist/Cart/Compare/Preferences & Admin tables (`OrderTimeline.tsx`, `Admin*.tsx`), `Button.tsx` icon alignment fix, 4-char password minimum, `admin:admin` local credentials, `Node16` server tsconfig, `.gitignore`, `render.yaml`, `DEPLOYMENT.md`, and updated markdown guides | `npm run verify` PASS; `npm run build` PASS; `npm test` (25/25) PASS; `npm run test:e2e` (Light & Dark axe accessibility, AuthDrawer, Checkout, Admin Orders, Track Order, 375px mobile) PASS | Push to `https://github.com/AzeuMark/melora-beauty` |
