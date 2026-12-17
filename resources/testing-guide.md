# Test plan and class walkthrough

## Check the supplied kit

After extracting, open PREVIEW.html in a browser. Select Next, choose Explore lips and expect six products. Search Merlot and open After Hours Lipstick. Select Dahlia and expect Sold out. Press Escape. Choose All to restore all 24. Scroll to the credit. If Python 3 is available run python resources/verify-kit.py from the main folder to check the original seed files. This preview has no checkout.

## Automated acceptance tests for the implementation

Use a new test database with fixtures from server/seeds. Reset it between tests. Keep tests isolated from all deployed services. Run npm test, npm run build and npm run test:e2e at the root. Install Playwright Chromium during the test setup.

| Test | Expected result |
| --- | --- |
| Seed twice after changing a stock value | 5 categories, 24 items, 49 unique SKUs, 2 codes. Edited stock survives |
| Anonymous load | Session token, public catalog, correct hero, eight featured products |
| Register with role field or access admin as a user | Rejected. One existing administrator remains |
| Guest reads private orders or another user opens an order | No customer data in response |
| Search Tea Rose, filter Lips, navigate back | Matching product and preserved query, no stale suggestions |
| Add two Tea Rose units then add another | One MB01-01 line with quantity 3. Different shades remain separate |
| Select MB02-02 | Dahlia is sold out and cannot be purchased |
| MB24-02 | Three Sage sponges appear in low stock |
| Submit without consent, with a real payment field or forged price | Request rejected, inventory unchanged |
| Two concurrent buyers request final unit | Exactly one success. Other receives stock conflict. No negative inventory |
| Repeat order with same key and payload | Same reference and one stock decrement. Changed payload returns 409 |
| Cancel twice | One restoration only. Invalid transition rejected |
| Review before completion or without purchase | Rejected. Valid completed review waits for admin approval |
| Change product price, archive it | Old receipt still shows original title, price and shade |
| Track with wrong reference or email | Same generic failure, no disclosure |
| Expire session during checkout | Session prompt and preserved bag. No duplicate order |
| Stop API or fail image loading | Retry action and stable layout with meaningful fallback |
| Upload invalid file or oversize image | Clear error and no inserted media |
| Check dashboard with one completed and one cancelled order | Only completed order contributes to sales and rankings |

## Price fixtures in pesos

| Cart | Code | Fulfillment | Expected |
| --- | --- | --- | --- |
| Rose Letter × 1 = ₱395 | None | Delivery | ₱480 |
| Rose Letter × 2 = ₱790 | PETAL50 | Delivery | ₱825 |
| Rose Letter × 2 = ₱790 | PETAL50 | Pickup | ₱740 |
| Rose Letter × 2 = ₱790 | GLOW10 | Delivery | Below minimum, ask to remove code |
| Rose Letter × 3 = ₱1,185 | GLOW10 | Delivery | ₱1,151.50 |
| Rose Letter × 4 = ₱1,580 | GLOW10 | Delivery | ₱1,422 |
| Rose Letter × 6 = ₱2,370 | GLOW10 | Delivery | ₱2,170 after ₱200 cap |

Also test shipping at 149999 and 150000 centavos, both voucher minimums one centavo below and at the threshold, and an expired quote. COD, GCash and card must each show the warning, require a new checkbox acknowledgment and avoid external payment traffic.

## Browser and accessibility checks

At 320, 375, 768, 1024 and 1440 px verify no horizontal page overflow, readable controls, visible focus, keyboard navigation and no accidental form submissions. Test 200% zoom, reduced motion, high contrast, screen reader announcements, dialog Escape and focus return. Test real touch scrolling and drawer behavior. Run axe and resolve serious findings. Reload deep links and verify every photo and footer. Check network responses for leaked secrets or personal details.

## Quick Walkthrough After Setup

1. Open http://localhost:5173 (desktop & mobile) and toggle between **Soft Luxury Light** and **Obsidian Dark** modes.
2. Scroll through the Hero carousel, Category & Featured carousels (including inner card photo arrows), and the **Client Stories** section.
3. Click **Shop → Lips → Rose Letter Lipstick → Tea Rose**. Add quantity `2` to the bag. Apply `PETAL50` and verify the `₱825` delivery total.
4. Complete guest checkout with GCash, confirm the order dialog, copy the reference, and review the printable receipt.
5. In a second private window, click **Sign in** in the header to open the slide-over Auth side panel, sign in with `admin` / `admin`, open **Orders**, click **Open details**, and click **Mark as confirmed**.
6. Return to the guest window, open `/track`, enter the order reference and email, and verify the live horizontal milestone tracker shows **confirmed**.

Before submission check the product selection with the partner group. Do not include administrator credentials, database URLs or real customer details in slides or screenshots.
