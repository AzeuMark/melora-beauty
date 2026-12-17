# Soft Luxury • Design System

MÉLORA Beauty supports both **Soft Luxury Light** and **Obsidian Champagne Dark** themes via CSS custom properties in `client/src/styles/tokens.css`, paired with frosted glassmorphism (`glass-panel`, `glass-card`, `glass-pill`, `header-glass`) and WCAG AA+ contrast in both modes.

## Color Tokens

### Light Theme (`data-theme="light"`)

| CSS token | Color | Role |
| --- | --- | --- |
| `--ivory` | `#FAF7F2` | Page canvas and inverse button text |
| `--paper` | `#FFFFFF` | Pure solid cards, forms, drawers, and Shop mega menu |
| `--blush` | `#EBCBC8` | Editorial panels and selected fills |
| `--blush-soft` | `#F3E3E0` | Subtle icon circles and soft hover tints |
| `--rose` | `#C88F91` | Decorative heart and soft accents |
| `--gold` | `#C6A46C` | Fine dividers, rating stars, and monogram details |
| `--ink` | `#3D2926` | Primary text, primary action buttons, and footer |
| `--ink-muted` | `#67524E` | Secondary descriptions and metadata |
| `--wine` | `#80414A` | Focus ring, eyebrows, emphasis, and links |
| `--error` | `#952735` | Error icon, message, and border |
| `--success` | `#27543F` | Confirmation status with icon and text |

### Obsidian Dark Theme (`data-theme="dark"`)

| CSS token | Color | Role |
| --- | --- | --- |
| `--ivory` | `#0B0B0E` | Deep neutral obsidian page canvas |
| `--paper` | `#141419` | Elevated velvet charcoal cards, modals, and drawers |
| `--blush-soft` | `#1C1C23` | Interactive icon badges and soft surface contrast |
| `--blush` | `#26252F` | Selected accent fills |
| `--rose` | `#DF9CA8` | Soft rose highlights |
| `--gold` | `#DFC086` | Champagne gold accents, stars, and dark-mode primary button hover |
| `--ink` | `#F5F3F0` | Crisp alabaster headings, body text, and primary buttons |
| `--ink-muted` | `#A9A7B2` | Silver-ash secondary copy |
| `--wine` | `#E8A6B2` | Luminous rose-petal links, eyebrows, and focus rings |
| `--error` | `#FF8E9B` | High-contrast dark error states |
| `--success` | `#7EE0AE` | High-contrast dark confirmation states |

Status pills (`placed`, `confirmed`, `dispatched`, `ready`, `completed`, `active`, `cancelled`, `archived`, `pending`, `open`) use dedicated theme-aware `--pill-*` variables in both modes.

---

## Type, Dimensions & Photography

- **Typography**: Locally bundled via Fontsource — **Cormorant Garamond** (500/600 normal & italic) for display headings and wordmark, **DM Sans** (400/500/600) for UI, controls, and tabular peso figures.
- **Scale**: Wordmark 30–40 px (`0.12em` tracking), `BEAUTY` 10–12 px (`0.42em`), H1 `clamp(44px, 6vw, 90px)`, H2 `clamp(32px, 4vw, 54px)`, body 16 px, inputs ≥ 16 px. Always use `tabular-nums` for peso totals and metrics.
- **Layout**: Max width `1440px`, gutters `max(16px, 5vw)`, 12-column desktop grid.
- **Photography**: `4:5` catalog frames with inner card Swiper photo carousels; `3:4` `object-cover object-top` portrait frames for the Client Stories showcase; custom MÉLORA monogram & favicon suite in `client/public/images/brand/`.

---

## Interaction Specifications

| Component | Behavior & Finish |
| --- | --- |
| Navigation | Left-aligned MÉLORA monogram & wordmark, centered desktop nav, pure opaque `bg-[var(--paper)]` Shop mega menu, right-side Dark/Light toggle, search, favorites, account, and bag pill. |
| Side-Panel Auth | Clicking **Sign in** or visiting a protected route opens the right-side `AuthDrawer` (`Sign in` / `Create account` tabs) without navigating away. |
| Buttons | Pill buttons (`min-h-[48px]` md, `40px` sm) with inline-flex icon + label alignment, active press micro-interaction, and busy spinner. `.btn-primary-contrast` ensures sharp dark-mode button legibility. |
| Fields & Comboboxes | Persistent labels, 12 px corners, 48 px height, accessible Radix & searchable Philippine location comboboxes with manual "Other" entry. |
| Carousels & Motion | Auto-playing hero & lookbook carousels, inner product card photo sliders, bidirectional scroll animations (`Reveal`, `MaskReveal`, `DepthCardReveal`, `GlideReveal`, `ParallaxImage`), top scroll progress bar, and full `<MotionConfig reducedMotion="user">` support. |
| Order Timelines | Shared horizontal `OrderProgressTracker` and `OrderActivityLog` across Confirmation, Track Order, Account Order Detail, and Admin Order Details. |
| Admin Workspace | Sticky frosted top bar, grouped glass sidebar, theme-aware Recharts analytics, and structured hoverable tables across Orders, Products, Categories, Inventory, Vouchers, and Audit History. |
