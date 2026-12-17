# Client implementation • MÉLORA Beauty

## 1. Scaffold and wire up

From client/, initialize a strict React + Vite TypeScript project without overwriting public/, .env.example or these plans. Use React Router, TanStack Query for remote data, Zustand for the local bag and preferences, React Hook Form with Zod, Tailwind CSS with its Vite plugin, Motion, Swiper, Lucide React, Radix primitives and Recharts. Install compatible releases together, type-check and lock them. Use Vitest, Testing Library, axe and Playwright. Keep fonts local.

| Target path inside client/ | Responsibility |
| --- | --- |
| index.html, vite.config.ts, tsconfig.json, package.json, package-lock.json, vercel.json | Entry, build, proxy and scripts |
| public/images/{banners,categories,lifestyle,products,showcase}/ | Preserve all supplied images |
| src/main.tsx, app/{router,providers,guards}.tsx | Query provider, error boundary, lazy routes and role redirects |
| src/styles/{tokens,base,motion}.css | Design tokens, typography, responsive states |
| src/components/layout/{Header,Footer,MobileMenu,Announcement}.tsx | Shared shell |
| src/components/ui/ | Button, Field, Select, Combobox, RadioGroup, Checkbox, Stepper, Drawer, Modal, Toast, Skeleton, Tabs, Table, ErrorState |
| src/features/home/ | Hero, CategoryShelf, FeaturedRail, Editorial, OrderGuide |
| src/features/catalog/ | Search, Filters, ProductCard, QuickView, Gallery, VariantPicker, Compare |
| src/features/bag/ and src/features/checkout/ | BagDrawer, BagPage, AddressFields, Quote, PaymentChoice, SimulationDialog, Receipt |
| src/features/account/ and src/features/help/ | Auth, Preferences, Orders, Tracker, Wishlist, FAQ, Contact, Policy |
| src/features/admin/ | AdminShell, Metrics, CatalogEditor, StockTable, OrderQueue, VoucherEditor, ContentEditor, Inbox, ReviewQueue |
| src/lib/{api,money,validation,images}.ts and src/stores/ | Typed HTTP, formatters, local state and migrations |
| src/pages/, src/tests/, e2e/ | Page composition, component tests and user journeys |

Create dev, build, lint, typecheck, test and test:e2e scripts. Vite proxies /api to DEV_API_TARGET without stripping /api. Build scripts must catch type errors. All browser calls use /api. Use credentials same-origin. Obtain a CSRF token via GET /auth/session before mutations. Refresh on login/logout. Send X-CSRF-Token and JSON content type, except FormData uploads. Treat 401 as a prompt to log in again, preserving the local bag. Do not retry order submission automatically with a new key.

## 2. Page map

| Route | What a visitor must be able to do |
| --- | --- |
| / | Navigate the hero, categories, featured collection, editorial picks, order guide and FAQ |
| /shop | Search, sort, filter, compare and paginate with shareable query strings |
| /product/:slug | Inspect photos, choose a variant, change quantity, save, add, buy now and read reviews |
| /wishlist and /compare | Remove items, select a variant and move to bag. Compare 2–3 items by price, finish, size, shades and stock |
| /cart and /checkout | Edit items, quote vouchers and shipping, check out as guest or user |
| /confirmation | Show the returned receipt, print, copy reference or track. On refresh without receipt offer lookup |
| /track | Look up progress with reference and email submitted in the body |
| /login and /register | Sign in or register. Return to the previous safe internal route. Redirect admin to /admin |
| /account and /account/orders/:reference | View own history, status and receipt. Submit reviews on completed purchases |
| /preferences | Clear recent items, favorites, comparison list and bag separately, with confirmation |
| /about, /how-to-order, /faq, /contact | Read the group story, use interactive steps, expand answers and submit inquiries |
| /policies/:slug | privacy, terms, shipping, returns. Unknown slugs use the 404 page |
| /admin and /admin/:section | Role-gated management workspace below |
| * | Branded 404 with Home and Browse links |

Use resources/website-content.md verbatim for credits, simulation copy and initial hero text. Each route sets a relevant title, restores scroll appropriately and moves keyboard focus to the main heading after navigation. Add skip link and back-to-top control.

## 3. Experience and data flow

1. Load public settings, categories, session and the initial product query. Display a narrow school notice and sticky header with centered wordmark, Shop mega menu, Our Story, search, favorites, account and bag count. Open menu by click or keyboard. On mobile provide a labeled menu drawer.
2. Build a manual three-slide, swipeable hero with count and arrows. Load the first banner eagerly, others lazily. The CTA changes both URL and active category. Below it show category photos, a draggable featured rail with visible arrows, “On the vanity”, why shop here, an interactive how-to guide, FAQs, then footer. Prefer actual completed-order rankings for a separate bestseller rail. Hide it when empty.
3. Search as the visitor types after 250 ms. Cancel stale requests, show up to five suggestions with thumbnail and price. Arrow keys traverse, Enter selects and Escape closes. Submit the full search on Enter without selection. Keep filters in URL, reset page to 1 on changes, preserve Back behavior. Show product count, removable filter chips, reset and mobile filter sheet with Apply. Default 12 per page, four columns on desktop, three on tablet and two on phones.
4. Use cards with image, brand, title, price, swatches, saved heart, quick view and stock label. Quick view and detail share variant state logic. First gallery photo is illustrative, second is a texture or category study. Give each accurate alt text. Zoom opens original image. No fictitious ingredients or SPF claims. Show type, finish, size, usage copy, inventory, approved reviews and same-category recommendations, excluding the current item. Store up to eight recently viewed slugs.
5. Multi-option items require a deliberate choice. A single option can default. Swatches set SKU and stock, update the spoken label and clamp quantity to min(10, stock). Unavailable variants stay visible. Buy Now starts a separate single-line checkout without erasing the bag. Add to Bag merges identical SKUs and opens the drawer. Expose undo removal.
6. Persist only versioned local arrays of SKUs/quantities or product slugs. Reconcile with live data on startup and before checkout. Flag archived and changed items visibly. Keep receipt, token, address and contact data out of persistent browser storage. Clear protected query data on logout.

## 4. Checkout

- Step 1 reviews the bag. Quote again after quantity, voucher or fulfillment changes. Format centavos / 100 with Intl.NumberFormat for en-PH and PHP. Show separate subtotal, savings, shipping, total and free-delivery progress. Pickup hides progress.
- Step 2 collects fictional name, email and Philippine mobile. Delivery adds region, province, city or municipality, barangay, street and postal code. Use searchable dependent selects from /locations. Clear all children when a parent changes. Include an “Other” path with validated text at each level and handle NCR without a province. Pickup clears delivery fields.
- Step 3 presents COD, GCash and card as simulation tiles. No real payment fields, QR codes or provider redirects. Show a review screen with edit links. Require a dialog with the exact warning and unchecked acknowledgment every time. Cancel preserves inputs.
- Generate a UUID for a submission attempt. On timeout keep the same key for identical retries. If the payload changes request a fresh quote and create a new key. Disable while submitting. For a changed quote require renewed confirmation. For a stock error offer to adjust quantities. Clear purchased bag lines only after success. Display printable receipt and timeline. A tracker should reveal status, dates and total only.

## 5. Admin workspace

Use a sidebar on large screens, labeled drawer on phones and the shared footer. Every form has edit, validation, cancel, save, busy, failure and success states. Show unsaved-change warnings. Invalidate affected lists and details on success.

| Section | Controls and verification |
| --- | --- |
| Overview | Date filter, completed demo value, orders by status, top SKUs, stock ≤5, accessible chart and equivalent table. Verify against orders |
| products, categories | Search, create, edit, archive, restore, preview, set featured, manage size, finish, description, image order, colors, immutable SKU and stock. Refuse category archival with active products |
| inventory | List by SKU, filter low or empty, adjust stock with reason and refresh on version conflicts |
| orders | Filter by reference, date and status. Open details, reveal fictional contact only there, show history, allow legal next actions only. Confirm cancellation |
| vouchers | Create, edit, deactivate and restore. Show sample totals and limits before saving |
| content | Manage banner image, copy, internal CTA, announcement, featured products and approved contacts. Keep school notice, footer and simulation immutable |
| inquiries, reviews | Read and mark inquiries resolved, approve or reject reviews. Display pending counts. No outbound email |

Run the tests in resources/testing-guide.md. Check first and last tab stops, all images, labels, deep links and reloads. Resolve errors before recording completion.
