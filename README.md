# Soot & Co.

Soot & Co. is a Next.js storefront and operations dashboard for a Pakistani summer menswear label — unstitched 4.5m suits and precision stitched shalwar kameez — launching Summer 2027. The app combines a public catalog/checkout experience with a protected admin workspace for orders, fulfillment, inventory, and cache revalidation.

## Tech stack

- Next.js 15 App Router, React 19, TypeScript
- Tailwind CSS 3 with a custom Soot & Co. palette (`kora`, `sand`, `charcoal`, `bottle`, `brass`, `whatsapp`)
- MongoDB Atlas via Mongoose
- Zod for request validation
- Lucide icons
- Google Analytics through `@next/third-parties`
- Fonts: Cormorant Garamond, Plus Jakarta Sans, Noto Nastaliq Urdu

## Getting started

```bash
npm install
cp .env.example .env.local
# fill in MONGODB_URI and ADMIN_API_KEY at minimum
npm run seed   # optional: populate products from lib/mockProducts.ts
npm run dev
```

Production build:

```bash
npm run build
npm start
```

Scripts:

- `npm run dev` — local development server
- `npm run build` — production build
- `npm start` — run the production build
- `npm run lint` — Next lint
- `npm run seed` — upsert catalog products/variants into MongoDB

## Environment variables

Copy `.env.example` to `.env.local` and configure:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_GA_ID` | Google Analytics measurement ID |
| `MONGODB_URI` | MongoDB Atlas connection string (server-only) |
| `ADMIN_API_KEY` | Shared secret for `/api/admin/*` and the admin login gate |
| `RESEND_API_KEY` | Optional Resend API key for order notification emails |
| `ORDER_NOTIFICATION_EMAIL` | Comma-separated recipients for new-order emails |
| `ORDER_NOTIFICATION_FROM` | Sender identity for order emails |
| `WHATSAPP_ORDER_WEBHOOK_URL` | Optional webhook for order notifications |
| `WHATSAPP_ORDER_WEBHOOK_TOKEN` | Optional bearer token for the WhatsApp webhook |

`lib/rateLimit.ts` also has a future Upstash swap point for `RATE_LIMIT_BACKEND=upstash` with `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`; today it uses an in-memory sliding-window limiter.

## Storefront routes

### Public pages

- `/` — homepage with hero, category strip, best sellers, trust band, and WhatsApp callout.
- `/shop` — full catalog browser backed by MongoDB. Supports `category`, `cut` (`unstitched`/`stitched`), and `sort` query params.
- `/unstitched` — unstitched 4.5m collection page with category/sort filters.
- `/stitched` — stitched S–XL collection page with category/size/sort filters and a size-guide modal.
- `/product/[slug]` — product detail page with breadcrumb, gallery/color variants, size/cut selector, quantity picker, stock status, add-to-cart, WhatsApp order link, fabric specs, and related products.
- `/checkout` — checkout form with shipping details, courier-grouped city picker, payment method selection, order summary, and order placement.
- `/order-confirmation` — post-checkout confirmation page reading the last order from `sessionStorage`.
- `/coming-soon` — early-access waitlist page.
- `/about` — brand story and pillars.
- `/contact` — contact channels plus a client-side inquiry form.
- `/fabric-guide` — data-driven fabric comparison, cut guide, and care do/don't content.
- `/admin` — protected operations dashboard.
- `/admin/login` — admin key login gate.

### Navigation and chrome

`components/StorefrontChrome.tsx` decides what chrome wraps each page:

- Storefront routes render `Navbar`, page content, `Footer`, `WhatsAppButton`, and `CartDrawer`.
- `/admin*` routes render only the page content, hiding storefront navigation, footer, WhatsApp button, and cart drawer while keeping providers intact.

`Navbar` includes the announcement bar, primary links, product search, cart button/count, and a mobile drawer. Product search currently uses the static `lib/mockProducts.ts` catalog.

`CartDrawer` shows cart items, free-delivery progress toward PKR 5,000, quantity controls, remove/clear actions, subtotal, and a checkout CTA.

### Cart behavior

`context/CartContext.tsx` provides the cart state:

- Items are keyed by `productId:variantColor:size`.
- Cart persists to `localStorage` under `sootco-cart-v2`.
- Adding an item opens the cart drawer.
- Quantity updates and removals are supported; subtotal and item count are derived.
- `models/Cart.ts` defines a Mongo cart schema with a 30-day TTL index, but the current storefront cart is localStorage-based.

### Checkout and orders

`components/CheckoutForm.tsx` collects:

- Full name
- Pakistani phone number with `03XX-XXXXXXX` formatting/validation
- Optional email
- City grouped by courier hubs (TCS, Leopards, PostEx, Trax, Other)
- Delivery address and optional notes
- Payment method: Cash on Delivery or Bank Transfer / Easypaisa / JazzCash

Checkout pricing rules:

- Free delivery at subtotal ≥ PKR 5,000; otherwise PKR 250 shipping.
- Prepaid methods receive a 5% discount.
- The form generates one idempotency key per checkout session and includes a hidden honeypot field.
- On success it stores the order snapshot in `sessionStorage` (`sootco-last-order`), clears the cart, and routes to `/order-confirmation`.

`POST /api/orders`:

- Rate-limits by client IP (5 requests/minute).
- Validates with `orderSchema` and rejects honeypot submissions.
- Returns an existing order for duplicate `idempotencyKey`.
- Resolves SKUs to active products/variants, validates size when provided, and checks stock.
- Atomically deducts variant stock with `$inc`; rolls back deductions if any item fails.
- Recalculates subtotal, shipping, prepaid discount, and total server-side.
- Creates an `Order` with `fulfillment.status = "PENDING"` and initial `statusHistory`.
- Responds with `orderNumber`, `createdAt`, and totals.
- Uses Next `after()` to send non-blocking notifications.

`GET /api/orders/track`:

- Rate-limits by client IP (15 requests/minute).
- Requires `orderNumber` and `phone`.
- Matches stored phone by digits, normalized PK format, or last 4 digits.
- Returns order status, courier, tracking number, items, payment summary, and placed date.

### Waitlist and contact

`POST /api/waitlist`:

- Rate-limits by client IP (5 requests/minute).
- Validates optional name and required contact (email or Pakistani phone).
- Normalizes contact to lowercase email or `+92...` phone.
- Stores unique contacts in `Waitlist`; duplicate contacts return a friendly 409.

`components/ContactForm.tsx` validates name, phone/email, subject, and message client-side, then simulates submission locally. It is not wired to a backend API yet.

## Catalog and caching

`lib/queries/products.ts` provides cached catalog reads:

- `getCachedProducts` — category/collection/featured/sort filtered product list.
- `getCachedProductBySlug` — single active product by slug.
- `getCachedCollectionProducts` — unstitched/stitched collections.
- `getCachedRelatedProducts` — related products for PDP.

Both cached queries use `unstable_cache` with tag `products` and a 300-second revalidate window. Admin stock updates and the cache-refresh endpoint revalidate this tag.

`GET /api/products` returns active products with optional `category`, `featured`, and `sort` (`price_asc`, `price_desc`, `newest`).

`GET /api/products/[slug]` returns one active product by slug.

## Data models

### `Product`

Fields include name, slug, category, description, Urdu tagline, price, GSM, cut length, care notes, featured/active flags, and embedded variants.

Variants contain SKU, color name/hex, size, stock, and images. SKUs are unique across products; category, active, price, featured, and variant SKU indexes support catalog queries.

### `Order`

Fields include unique `orderNumber`, optional unique sparse `idempotencyKey`, customer info, line items, payment totals/method/paid flag, fulfillment status/courier/tracking, and status history.

Fulfillment statuses: `PENDING`, `CONFIRMED`, `PACKED`, `DISPATCHED`, `DELIVERED`, `RTO_RETURNED`, `CANCELLED`.

Payment methods: `COD`, `BANK_TRANSFER`, `JAZZCASH`, `EASYPAISA`.

### `Waitlist`

Stores optional name, unique normalized contact, source, and timestamps.

### `Cart`

Defines session-based cart items and a TTL expiry index for future server-side cart use.

## Admin operations

### Access control

- `/admin` checks the `soot_admin_session` cookie server-side and redirects unauthenticated users to `/admin/login`.
- `/admin/login` posts the admin key to `POST /api/admin/login`.
- `POST /api/admin/login` verifies `ADMIN_API_KEY` and sets an HMAC-SHA256 signed session token in an `HttpOnly`, `SameSite=Lax`, `Secure`-in-production cookie (`Max-Age=28800`, 8 hours). The raw admin key is never stored in `localStorage`.
- `POST /api/admin/logout` clears the session cookie.
- `lib/adminAuth.ts` allows protected admin APIs to authenticate with either the `x-admin-key` header or the session cookie.

### Admin dashboard

`components/AdminDashboard.tsx` provides:

- Orders tab
  - Newest-first order list
  - Status filter pills for all fulfillment statuses with counts
  - Search by order number, phone, or customer name
  - Expandable row editor for status, courier (`PostEx`, `TCS`, `Leopards`, `Trax`), tracking number, payment verification, and optional status note
  - Checkbox selection, select-all-visible, and bulk status update bar
  - CSV export for selected and/or filtered orders
- Inventory tab
  - Product search across name, slug, category, SKU, color, and size
  - Expandable variant tables with inline stock editing
  - `Low Stock` badge for stock ≤ 3 and `Out of Stock` for 0
  - Low-stock variant count badge on the Inventory tab
- Header actions
  - `Refresh Storefront Cache` calls `POST /api/admin/revalidate`
  - Logout clears the admin session
- Toast notifications for actions and errors

Admin pages set `robots: { index: false, follow: false }`.

### Admin API routes

- `GET /api/admin/orders` — list orders newest first; supports `status`, `search`, and `limit` (max 500).
- `PATCH /api/admin/orders/[id]` — update fulfillment status/courier/tracking, payment `isPaid`, and optional note; pushes status history when status changes.
- `PATCH /api/admin/orders/bulk` — bulk update `fulfillment.status` for up to 500 order IDs and append status history.
- `GET /api/admin/orders/export` — CSV export with columns: Order #, Name, Phone, City, Address, COD Amount, Items, Payment Method, Status, Tracking #.
- `GET /api/admin/products` — list all products including inactive items for inventory management.
- `PATCH /api/admin/products/[id]/stock` — update one variant SKU's stock and revalidate the `products` cache tag.
- `POST /api/admin/revalidate` — `revalidateTag("products")` plus storefront paths `/`, `/shop`, `/unstitched`, `/stitched`.
- `POST /api/admin/login` / `POST /api/admin/logout` — session lifecycle.

## Notifications

After order creation, `lib/notifications.ts` runs non-blocking via Next `after()`:

- Resend email to `ORDER_NOTIFICATION_EMAIL` when `RESEND_API_KEY` is configured.
- WhatsApp/order webhook POST when `WHATSAPP_ORDER_WEBHOOK_URL` is configured, with optional bearer token.
- Failures are logged without blocking the checkout response.

## Validation and utilities

`lib/validation.ts` defines Zod schemas for waitlist, checkout orders, admin order patch, admin bulk patch, and admin stock patch. It also normalizes Pakistani phone numbers and waitlist contacts.

`lib/apiResponse.ts` standardizes API responses as `{ success, data }` or `{ success: false, error }`, including Zod errors, duplicate-key handling, and generic 500s.

`lib/rateLimit.ts` provides a sliding-window limiter with `clientIp()` and `tooManyRequests()` helpers.

## SEO, PWA, and structured data

- Root metadata includes title template, description, keywords, OpenGraph, Twitter card, canonical URL, and robots.
- Page-level metadata is set for shop, collections, product pages, checkout, contact, about, fabric guide, and admin.
- `app/robots.ts` allows crawling and points to the sitemap.
- `app/sitemap.ts` includes home, unstitched, stitched, and fabric guide.
- `app/manifest.ts` provides PWA manifest metadata.
- `components/StructuredData.tsx` emits Organization and ClothingStore JSON-LD.
- `@next/third-parties/google` loads GA only when `NEXT_PUBLIC_GA_ID` is set.

## Catalog seeding

`scripts/seed.ts` (`npm run seed`) upserts `lib/mockProducts.ts` into MongoDB:

- Maps display categories to DB category slugs.
- Expands each product variant across all applicable sizes using `skuForSize`.
- Sets Urdu tagline, price, GSM, care notes, active/featured flags, and variant stock/images.
- Safe to re-run because it upserts on `slug`.

## Design system

Tailwind theme tokens:

- `kora` `#F9F7F2` — primary background
- `sand` `#F1ECE3` — secondary surface
- `charcoal` `#1E2421` — primary text/dark surfaces
- `bottle` `#1B3B2B` — brand accent
- `brass` `#B89B72` — warm accent/borders
- `whatsapp` `#25D366` — WhatsApp actions

Global styles include smooth scrolling, selection colors, fade-in-up animations with reduced-motion support, and a subtle `fabric-grain` texture used on placeholder product surfaces until real photography is added.

## Notes and current limitations

- Homepage best sellers, category strip counts, and navbar search still use the static `lib/mockProducts.ts` catalog; shop/collection/PDP reads use the MongoDB-backed cached catalog.
- Product imagery is currently placeholder/tinted fabric surfaces driven by variant colors.
- The contact form is client-side only and does not persist submissions.
- The rate limiter is in-memory and best suited to a single Node instance; use the documented Upstash swap point for multi-instance deployments.
- `models/Cart.ts` exists for future server-side carts, but the active cart is localStorage-based.
