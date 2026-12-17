# MongoDB data dictionary

Use Mongoose collections below. Every application document has _id ObjectId, createdAt and updatedAt UTC Date, plus a nonnegative integer version for conditional edits. Sessions follow the store format. Required unless marked ?. “string[]” means an array. “ref” means an ObjectId reference. Keep slugs in lowercase ASCII. Never use binary floating point for money.

| Collection | Fields and embedded structures | Indexes and constraints |
| --- | --- | --- |
| users | name string, email normalized string, passwordHash private string, role admin or user, active boolean | unique email, unique partial role where role=admin. Registration always sets user |
| sessions | _id opaque session ID, session serialized data with userId?, csrf and anonymous scope, expires Date | TTL on expires. Check expiry at read time |
| categories | slug, name, image path strings, sort integer, active boolean | unique slug, active + sort |
| products | slug, name, brand, category (category slug), kind, size, finish, description, alt strings, priceCentavos integer, images string[], variants Variant[], featured and active booleans | unique slug, unique multikey variants.sku, category + active + priceCentavos, featured + active. Check duplicate SKUs within a document in application code |
| vouchers | code uppercase string, kind percent or fixed, value integer, minCentavos and capCentavos integers, active boolean | unique code. Percent 1–100, fixed in centavos, positive cap |
| quotes | tokenHash, scopeHash, cartDigest strings, totals Totals, expiresAt Date, consumed boolean | unique tokenHash, TTL on expiresAt after 10 min lifetime. Check expiry independently |
| orders | reference string, userId? ref users, scopeHash, idempotencyKey, payloadHash strings, customer Customer, fulfillment delivery or pickup, address? Address, method cod/gcash/card, simulated true, acceptedAt Date, items Line[], voucherCode? string, totals Totals, status string, history Event[] | unique reference, unique (scopeHash,idempotencyKey), userId + createdAt desc, status + updatedAt desc |
| reviews | productSlug string, userId ref users, orderId ref orders, rating integer 1–5, text string, status pending/approved/rejected | unique (productSlug,userId), productSlug + status |
| inquiries | reference, name, email, message strings, status open/resolved | unique reference, status + createdAt |
| settings | key home, announcement string, banners Banner[], contacts {email?,phone?,location?,socials?} | unique key. One home record. Fixed footer and warning live in application code |
| media | mime string, bytes Buffer, alt string, uploadedBy ref users | _id. Serve images separately, exclude bytes from lists |
| audit | actor ref users, action, target, reason strings, changes limited to business fields | target + createdAt, actor + createdAt. Append-only, no secrets or customer details |

## Embedded records

- Variant — sku immutable string, label string, hex string matching #RRGGBB or null, stock integer 0–99999. Prefer active=false to retire a variant. Missing active defaults true. Low stock is 1–5, sold out is 0.
- Customer — name 2–80 characters, email normalized ≤254, mobile stored as +639 followed by nine digits. Accept 09 plus nine digits or the normalized format.
- Address — region, province (nullable for NCR), city, barangay, street and postalCode strings. Postal code exactly four digits. Other fields 1–120 characters. No delivery data on pickup.
- Line — productSlug, name, brand, sku, label, image strings, unitCentavos, qty and lineCentavos integers. Snapshot at checkout, never update after catalog changes.
- Totals — subtotalCentavos, discountCentavos, shippingCentavos, totalCentavos nonnegative integers. Currency PHP.
- Event — status, at UTC Date, actorId? ref users and optional internal reason. Guest lookup excludes actors and notes.
- Banner — image path, alt, eyebrow, heading, body, cta and href strings. Limit to internal /shop or /product paths. Reject protocol-relative links. Require 1–5 banners.
- In catalog and voucher inputs enforce bounded integers, price 1–10000000 centavos, nonempty trimmed labels, 1–24 variants per product and 1–8 images. Cap titles at 100 and descriptions at 1500 characters.

## Relationships and lifecycle

One category contains many products. A product embeds many variants. An order has one optional account and many line snapshots. Guest orders remain guest records even if an account later uses that email. A signed-in purchaser may review several distinct products. An admin can have many audit events. Queries on slugs must preserve the historical slug. Do not hard-delete sold items or disable the last admin.

Seed shapes match the three JSON files. Example SKU MB01-01 refers to Tea Rose in rose-letter-lipstick. Seed categories first, resolve all product categories, validate every image path during local setup, create indexes before accepting traffic, then insert only missing records. Keep session and quote expiry indexes separate from order storage. Delivery fees, low stock thresholds and immutable demo notices are code-level settings.
