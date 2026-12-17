# Server and repository build plan

## Bootstrap

Build two independent npm packages under one private root package. Avoid imports outside each hosting root. Use strict TypeScript, Node LTS, Express, Mongoose, Zod, argon2, express-session with connect-mongo, helmet, express-rate-limit, multer, sharp, cloudinary, dotenv and structured logging with redaction. Development tools include tsx, Vitest, Supertest and mongodb-memory-server. Use a transaction-capable MongoDB replica set for tests and local demos. Lock all direct and transitive versions.

| Path | Contents |
| --- | --- |
| /package.json, /scripts/setup.mjs, /scripts/dev.mjs, /scripts/verify.mjs | Cross-platform orchestration, demo setup and seed validation |
| server/package.json, package-lock.json, tsconfig.json | npm scripts and build output dist/ |
| server/seeds/{products,categories,vouchers}.json | Supplied data. Keep outside dist and resolve from server working directory |
| server/src/index.ts, app.ts | Database startup, shutdown, HTTP listener and testable Express factory |
| src/config/{env,db,session}.ts | Validated settings and database lifecycle |
| src/middleware/ | requestId, session, csrf, requireUser, requireAdmin, validate, limits, errors |
| src/modules/{auth,catalog,orders,vouchers,reviews,inquiries,content,media,analytics,locations}/ | Each module owns model, schema, service, controller and router as needed |
| src/lib/{money,reference,redact,errors}.ts | Pure calculations, random identifiers, logging and error helpers |
| src/scripts/{seed,admin}.ts | Safe repeatable initialization and interactive administrator setup |
| src/data/locations.json | Explicit classroom examples and selector hierarchy |
| tests/{unit,integration,fixtures}/ | Pricing, permissions, inventory races and API tests |

Paths beginning src/ in this table are relative to server/. Compile to dist/index.js with a compatible module format. Provide dev, build, start, typecheck, lint, test, seed and admin scripts. Use process.env.PORT on 0.0.0.0 in hosting, loopback only in local memory mode. Use graceful shutdown for HTTP, MongoDB and the ephemeral replica set.

1. Root npm run setup invokes Node scripts without preinstalled third-party modules. Check Node, install both packages via npm ci with matching lockfiles, create missing local env files from examples, generate a cryptographically random 32-byte session secret locally and verify seed relationships and asset paths. Never overwrite an existing .env. Use npm install during initial lockfile creation.
2. Root npm run dev starts both package dev scripts, prefixes output, handles Ctrl+C and prints local addresses. In development only, DB_MODE=memory creates a single-member MongoMemoryReplSet with wiredTiger. Seed after indexes exist. Generate a random disposable admin password and show once in the local terminal only. Never write that password to logs. Explain the first-use download and reset on shutdown. If download fails, explain how to switch to Atlas. Never silently fall back to memory in production.
3. DB_MODE=atlas requires MONGODB_URI. Production requires https CLIENT_ORIGIN and a strong SESSION_SECRET. With SEED_ON_START=true run idempotent initial insertions. Initial admin creation requires private ADMIN_EMAIL and ADMIN_PASSWORD if none exists. Remove bootstrap values after creation. Later runs preserve credentials. No default password and no public setup route.
4. Root npm test runs both suites. Root npm run build checks types, lint and both builds. Root npm run test:e2e launches test-only services with isolated data and Playwright. Never run tests against hosted data.

## Business rules

- Categories, product slugs and SKUs are stable. Load categories before products. Validate all JSON with the same schemas used by admin routes. Match category by slug. Seed via upsert with $setOnInsert and unique indexes. Repeat without resetting stock, voucher state, uploaded photos, approvals or settings. Initialize home copy from resources/website-content.md and use the three local banner paths. Store no fake testimonials.
- Include a small labeled practice location tree with “Region X → Misamis Oriental → Manticao → Poblacion” and “Region X → Misamis Oriental → Naawan → Poblacion”. Support other Philippine addresses by manual entry at any level. Never represent the preset list as nationwide coverage. Reject inconsistent known parent-child pairs. Use the same validators for the frontend and server.
- Keep checkout amounts as safe integers in centavos. Merge duplicate SKU rows before checking limits. Require 1–24 distinct active SKUs, 1–10 units per SKU. Fetch current prices and verify category, item and variant availability. A bag does not reserve inventory.
- subtotal = sum(unit price × qty). Shipping is zero for pickup or subtotal ≥150000, otherwise 8500. Normalize a single voucher by trimming and uppercasing. GLOW10 gives 10% at 100000 or higher, capped at 20000. PETAL50 takes 5000 off at 50000 or higher. Round percentages down to whole centavos. Discount = min(raw discount, cap, subtotal). Total = subtotal − discount + shipping. Reject invalid, inactive or below-minimum codes with reasons. No stacking. Display sales as demo amounts.
- Return a short-lived quote identifier bound to session, sorted cart, item prices, voucher, fulfillment and totals. Store a digest and expiry in quotes. At submit, check idempotency first, verify quote ownership and expiry, recompute and compare. Never accept client totals. On differences send 409 and a new quote if possible. Require simulationAccepted exactly true, a method from cod, gcash, card and no payment fields.
- Inside one MongoDB transaction recheck current records, update each SKU in sorted order using one $elemMatch on sku and stock ≥ qty, positional decrement and version increment. If any update fails abort all writes. Create an immutable line snapshot, unique reference, order and initial history. Mark quote consumed. Retry transient transaction failures safely. On duplicate idempotency key compare request hashes and return original response only for the same payload and session. Never subtract stock twice.
- Delivery path is placed → confirmed → dispatched → completed. Pickup is placed → confirmed → ready → completed. Both may move from placed or confirmed to cancelled. Validate source state and version in a conditional update. Restore each cancelled line once within the same transaction, including archived products. Retain SKUs referenced by orders. Completed and cancelled are terminal.
- Only completed orders count toward revenue and bestseller rankings. Sum recorded totals including shipping for overview, group line quantities by SKU for ranking, exclude cancelled orders. Group dates in Asia/Manila and store UTC timestamps. Only signed-in purchasers of a completed item can submit one review per product. Public reads show approved reviews only.
- Inquiries create a dashboard entry. No email integration needed. Provide printable receipts, in-app statuses and copyable references. Keep payment simulation enabled in every environment.

## Protection and operations

Use opaque server sessions in MongoDB. Regenerate on login and registration, destroy on logout, invalidate on password changes. Use HttpOnly, SameSite=Lax, Path=/ and Secure in HTTPS hosting. No Domain attribute. Set proxy trust to the verified hosting proxy configuration. Disable caching for session and private responses, including the Vercel proxy. Return a session-bound random CSRF token, rotate with sessions, require it plus an exact allowed Origin on mutations. Never allow wildcard credentials. Use HTTPS and the same-origin proxy in deployment.

Hash passwords with Argon2id. Use generic authentication failures. Limit login and guest tracking (start at 5 failed requests per 15 minutes per IP and identifier), registration, inquiry, upload and checkout traffic. Use an appropriate shared limit store when scaling. Limit JSON to 64 KB, validate allowlisted fields, cap pagination, escape search input, render text without HTML and reject untrusted query operators. Validate user ownership server-side on every private read. Log request IDs, status and timing only. Redact all cookies, tokens, contacts and secrets. Provide generic public errors with private diagnostics.

Admin photo uploads accept one JPEG, PNG or WebP up to 4 MB. Check actual bytes and decoded dimensions, limit pixels, re-encode with sharp to strip metadata, randomize filenames. With CLOUDINARY_URL configured upload through the server and return the secure asset URL. Without it persist normalized images up to 1 MB in MongoDB media, serve by ID with the correct MIME and nosniff. Support existing local files by validated path. Never write hosted files to the service filesystem. Reject arbitrary remote URLs.

After assessment the group should remove hosted practice data, revoke secrets and stop services. Keep images and source code in the private project. Document recovery steps for failed migrations and create a backup before any destructive maintenance.
