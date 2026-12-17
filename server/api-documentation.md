# HTTP contract • v1

Use base /api. All paths below are relative. Return JSON except image reads. Dates use ISO 8601 UTC. Return {data: value} or {data: [...], meta: {page,limit,total,pages}}. Default page 1, limit 12, maximum 50. Lists have stable ordering with a slug or ID tie-breaker. Use status 200 for reads, updates and replays, 201 for creates. No private response caching.

All browser mutations require same-origin session cookie, exact Origin and X-CSRF-Token from GET /auth/session. JSON inputs reject unknown keys. Limit strings and validate IDs. Only admin routes expose customer details beyond the owner’s receipt. Never serialize internal password hashes, tokens other than the CSRF and quote tokens, session IDs, order hashes or private notes.

## Public and session endpoints

| Method and path | Input | Success data |
| --- | --- | --- |
| GET /health | none | {ok:true,db:"ready"} after indexes and seed. Otherwise 503 |
| GET /auth/session | cookie optional | {user:null or {id,name,email,role},csrfToken} |
| POST /auth/register | name,email,password (4–128 chars) | New user session plus rotated csrfToken. No role input |
| POST /auth/login | email (or username),password | Session as above |
| POST /auth/logout | empty object | {signedOut:true}. Re-fetch session |
| GET /settings | none | Announcement, banners, approved contacts |
| GET /categories | none | Active categories ordered by sort |
| GET /locations | none | {regions:[{name,provinces:[{name,cities:[{name,barangays}]}]}],allowManual:true} |
| GET /products | q,category,kind,brand,shade,minCentavos,maxCentavos,inStock,featured,sort,page,limit,slugs | Active product array using seed shape. Search name, brand, kind and shade. slugs is a comma list of up to 24. sort is featured, price-asc, price-desc, newest or bestsellers |
| GET /products/:slug | slug | Active product plus rating average and count. Null average with zero reviews |
| GET /products/:slug/reviews | page,limit | Approved rating, text, date. No author email |
| POST /quotes | items[{sku,qty}],fulfillment,voucherCode? | {quoteToken,expiresAt,items,totals,remainingForFreeShippingCentavos} |
| POST /orders | See example. Required Idempotency-Key UUID | {reference,status,simulated,items,totals,fulfillment,method,history,createdAt} |
| POST /orders/track | reference,email | {reference,status,fulfillment,history:[{status,at}],totalCentavos}. Same 404 for either mismatch |
| POST /inquiries | name,email,message (10–1500 chars) | {reference,status:"open"} |
| GET /media/:id | image id | Validated normalized image bytes |

## Signed-in users

| Method and path | Input | Success data |
| --- | --- | --- |
| GET /me/orders | page,limit | Own references, dates, totals and statuses |
| GET /me/orders/:reference | own reference | Receipt with own items and history. 404 for any other owner |
| POST /products/:slug/reviews | orderReference,rating,text (5–800 chars) | {id,status:"pending"} after ownership, completion and duplicate checks |

## Administrator only

All list endpoints take page, limit and simple allowlisted filters. For changes to existing documents require version in the body. Increment version on success and return the updated record. Archive with active=false. Never expose hard delete for orders or products. Audit administrator changes. Expand each table row into the methods shown.

| Method and path | Input → output |
| --- | --- |
| GET /admin/metrics | from,to as Manila calendar dates → {completedValueCentavos,orderCounts,topSkus,byDay,lowStockCount} |
| GET /admin/products and GET /admin/products/:slug | q,category,active → full products including archived and versions, or one record |
| POST /admin/products and PATCH /admin/products/:slug | Full product on create, changed allowed fields on edit → product. Use inventory endpoint for existing stock. Preserve existing SKU strings |
| GET /admin/categories, POST /admin/categories, PATCH /admin/categories/:slug | Category list or category shape → list or single record |
| GET /admin/inventory | lowOnly,q → rows with productSlug,sku,label,stock,productVersion |
| PATCH /admin/inventory/:sku | stock,version,reason → updated row and version |
| GET /admin/orders and GET /admin/orders/:reference | status,from,to,q → summary list or full order |
| PATCH /admin/orders/:reference/status | status,version,reason? (required for cancellation) → updated order with history |
| GET /admin/vouchers, POST /admin/vouchers, PATCH /admin/vouchers/:code | Voucher list or voucher shape → list or single record. Code immutable |
| GET /admin/settings and PATCH /admin/settings | Current settings or changed announcement,banners,contacts → settings with version |
| POST /admin/media | multipart fields file and alt → {url,alt} |
| GET /admin/inquiries and PATCH /admin/inquiries/:id | status filter or status,version → inbox or updated record |
| GET /admin/reviews and PATCH /admin/reviews/:id | status filter or status,version → review list or moderated record |

## Worked checkout

First call GET /api/auth/session and retain its cookie. Add the returned token to X-CSRF-Token. POST /api/quotes with

```json
{"items":[{"sku":"MB01-01","qty":2}],"fulfillment":"delivery","voucherCode":"PETAL50"}
```

Expected monetary fields in data.totals

```json
{"subtotalCentavos":79000,"discountCentavos":5000,"shippingCentavos":8500,"totalCentavos":82500}
```

POST /api/orders with a fresh Idempotency-Key such as 6ffb689f-38cb-45dd-97a3-b399ce61897d. Substitute the quote token and use fictional data only.

```json
{
  "quoteToken":"use-returned-token",
  "items":[{"sku":"MB01-01","qty":2}],
  "fulfillment":"delivery",
  "voucherCode":"PETAL50",
  "customer":{"name":"Demo Student","email":"guest@example.com","mobile":"09000000000"},
  "address":{"region":"Region X","province":"Misamis Oriental","city":"Manticao","barangay":"Poblacion","street":"Demo Street 1","postalCode":"0000"},
  "method":"gcash",
  "simulationAccepted":true
}
```

Illustrative response excerpt

```json
{"data":{"reference":"MLR-5F927B8436ADA92C5C901CCD7ABE43F2","status":"placed","simulated":true,"totals":{"subtotalCentavos":79000,"discountCentavos":5000,"shippingCentavos":8500,"totalCentavos":82500}}}
```

Generate references using at least 16 random bytes in production builds of the demo. Track with POST /api/orders/track and the returned reference plus guest@example.com. For pickup omit address and expect 74000. To confirm an order as admin PATCH /api/admin/orders/{reference}/status with {"status":"confirmed","version":0} using the actual current version.

## Errors

```json
{"error":{"code":"STOCK_CHANGED","message":"Review the quantity in your bag.","fields":{"items.0.qty":"Only one left."},"requestId":"req-demo"}}
```

400 malformed JSON, 401 sign-in needed, 403 forbidden or invalid CSRF, 404 missing or inaccessible, 409 stock/version/quote/idempotency conflict, 413 oversized, 415 unsupported upload, 422 invalid fields or voucher, 429 rate limit with Retry-After, 500 unexpected, 503 database unavailable. Return field errors on 422. Keep responses free of stacks, raw database errors and contact details. Use QUOTE_CHANGED, QUOTE_EXPIRED, STOCK_CHANGED, INVALID_TRANSITION, VERSION_CONFLICT and KEY_REUSED to distinguish 409 recovery.
