# Atelier

A full-stack e-commerce store for a fictional clothing and jewelry brand, built as a portfolio project. It covers the whole path from catalog to paid order: product pages, cart, Stripe Checkout, a verified webhook, customer accounts, and a role-protected admin panel with sale prices and configurable home-page banners.

**Live demo:** <https://ecommerce-store-three-khaki-70.vercel.app>
**Payments run in Stripe test mode.** Use card `4242 4242 4242 4242`, any future expiry date and any CVC. No real money is charged.

> Atelier is a fictional brand. It has no connection to any real company, and the product images are AI-generated illustrations.

## Screenshots

Click a thumbnail to open the full-size image.

<table>
<tr><td align="center" width="33%"><a href="public/ateiler_screenshots/screenshot_1.jpg"><img src="public/ateiler_screenshots/screenshot_1.jpg" alt="Home" width="260"></a><br><sub>Home</sub></td><td align="center" width="33%"><a href="public/ateiler_screenshots/screenshot_2.jpg"><img src="public/ateiler_screenshots/screenshot_2.jpg" alt="Product page" width="260"></a><br><sub>Product page</sub></td><td align="center" width="33%"><a href="public/ateiler_screenshots/screenshot_3.jpg"><img src="public/ateiler_screenshots/screenshot_3.jpg" alt="Cart" width="260"></a><br><sub>Cart</sub></td></tr>
<tr><td align="center" width="33%"><a href="public/ateiler_screenshots/screenshot_4.jpg"><img src="public/ateiler_screenshots/screenshot_4.jpg" alt="Stripe Checkout" width="260"></a><br><sub>Stripe Checkout</sub></td><td align="center" width="33%"><a href="public/ateiler_screenshots/screenshot_5.jpg"><img src="public/ateiler_screenshots/screenshot_5.jpg" alt="Order confirmation" width="260"></a><br><sub>Order confirmation</sub></td><td align="center" width="33%"><a href="public/ateiler_screenshots/screenshot_6.jpg"><img src="public/ateiler_screenshots/screenshot_6.jpg" alt="Checkout (test mode)" width="260"></a><br><sub>Checkout (test mode)</sub></td></tr>
</table>

<details>
<summary>Admin panel</summary>

<table>
<tr><td align="center" width="33%"><a href="public/ateiler_screenshots/admin/admin_screenshot_1.jpg"><img src="public/ateiler_screenshots/admin/admin_screenshot_1.jpg" alt="Overview" width="260"></a><br><sub>Overview</sub></td><td align="center" width="33%"><a href="public/ateiler_screenshots/admin/admin_screenshot_2.jpg"><img src="public/ateiler_screenshots/admin/admin_screenshot_2.jpg" alt="Orders" width="260"></a><br><sub>Orders</sub></td><td align="center" width="33%"><a href="public/ateiler_screenshots/admin/admin_screenshot_3.jpg"><img src="public/ateiler_screenshots/admin/admin_screenshot_3.jpg" alt="Products" width="260"></a><br><sub>Products</sub></td></tr>
<tr><td align="center" width="33%"><a href="public/ateiler_screenshots/admin/admin_screenshot_4.jpg"><img src="public/ateiler_screenshots/admin/admin_screenshot_4.jpg" alt="Banners" width="260"></a><br><sub>Banners</sub></td></tr>
</table>

</details>

## Features

**Storefront**
- Home page with a configurable hero and four promo panels (see "Banners" below)
- Catalog with filters by category, product type, size, color and sale. Filter options are derived from the products in the database, so new products appear automatically
- Product page with a thumbnail gallery, full-screen zoom, size selection and stock awareness
- Sale prices with an optional start and end date; the cart re-checks prices and shows a notice when they changed
- Cart stored in `localStorage`, validated with Zod when read back
- Languages: English (default, no URL prefix), French and German via `next-intl` (translation of the interface is in progress)
- Responsive layout with a mobile menu, loading states and branded 404 / error pages

**Checkout and payments**
- Stripe Checkout (hosted page), guest checkout and signed-in checkout
- Server-side pricing and a verified, idempotent webhook (details below)

**Accounts**
- Email and password sign-up and sign-in with Better Auth; Google sign-in appears when its keys are configured
- Order history for signed-in customers

**Admin panel** (`/admin`, role-protected)
- Overview with revenue and order counts
- Orders table with status filter, "mark shipped" and cancel for unpaid orders
- Product management: create, edit, enable / disable, delete, stock changes, sale price
- Banner management: priority, on/off switch and optional dates

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS, `motion` |
| Database | MongoDB Atlas with Mongoose |
| Auth | Better Auth with the MongoDB adapter |
| Payments | Stripe Checkout and webhooks |
| Validation | Zod |
| i18n | next-intl |
| Tests | Vitest |
| CI / Hosting | GitHub Actions / Vercel |

## Architecture

The app is one Next.js project. Route handlers and pages stay thin: they validate input with Zod and call services in `server/modules`.

```mermaid
flowchart LR
    Browser --> Next["Next.js app (Vercel)"]
    Next --> Services["server/modules: products, orders, payments, banners"]
    Services --> Mongo[("MongoDB Atlas")]
    Next -->|create Checkout Session| Stripe
    Stripe -->|signed webhook| Next
```

```
app/
  [locale]/(shop)/    storefront, cart, account, login
  [locale]/(admin)/   admin panel
  api/                checkout, cart prices, Stripe webhook, auth
components/           UI (shop, cart, auth, admin)
i18n/ messages/       routing and translations (en, fr, de)
server/
  lib/                db connection, auth, Stripe client, rate limiter, money, role guard
  modules/
    products/         model, schema, catalog filters, pricing (sales), admin operations
    orders/           model, service, status transitions
    payments/         checkout session, webhook handler
    banners/          model, schema, home layout, admin operations
tests/                unit tests
scripts/              seed data, set-images, make-admin
```

## How a payment works

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    participant DB as MongoDB
    participant ST as Stripe
    B->>S: POST /api/checkout (sku + qty only)
    S->>DB: read prices, reserve stock, create order (pending)
    S->>ST: create Checkout Session
    ST-->>B: redirect to hosted payment page
    ST->>S: webhook checkout.session.completed
    S->>S: verify signature, check amount and currency
    S->>DB: pending -> paid (conditional update)
    B->>S: return to success page
```

Decisions behind it:

- **The client never sends prices.** The browser sends only `sku` and quantity. The server reads prices from the database, applies any active sale and calculates the total. Money is stored as integer cents.
- **Orders are snapshots.** Names and the price actually charged are copied into the order, so later edits to a product do not change past orders.
- **Stock is reserved atomically.** Reserving stock and creating the pending order happen in one MongoDB transaction, with a conditional `stock >= qty` update. If the Stripe session cannot be created, or it expires, the order is cancelled and the stock is returned.
- **Only the webhook marks an order as paid.** The success page does not claim payment. The webhook verifies Stripe's signature on the raw body, checks that the amount and currency match the order, and only then updates the order.
- **The webhook is idempotent.** The transition `pending -> paid` is a conditional update, so a replayed event changes nothing.
- **Order statuses are an explicit state machine** (`pending`, `paid`, `shipped`, `cancelled`, `refunded`). Money-related statuses are changed only by Stripe events. An admin can only ship a paid order or cancel an unpaid one.

## Sale prices and banners

- A product can have a percentage sale (1-90%) with an optional start and end day (UTC, whole days, end exclusive). The current price, the old price and the percentage are computed in one place (`pricing.ts`) and used by the catalog, the product page, the cart check and checkout.
- The home page shows the highest-priority live banner as the hero and four panels below it. When more than four candidates exist, the panels rotate hourly with a seeded shuffle so every banner gets shown over time. The page is cached and revalidated every 60 seconds.

## Security

- Stripe webhook signature verification; secrets only in environment variables
- Zod validation on API input and on query parameters
- Role checks on the server (admin layout, every admin page and every server action), not only in the UI; non-admins get a 404
- The `role` field cannot be set by a user at sign-up
- Open-redirect protection for the `next` parameter on the login page
- Rate limiting on `/api/checkout` (counter in MongoDB with a TTL index)
- Security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`
- Content-Security-Policy in report-only mode

## Testing

```bash
npm test
```

Unit tests (Vitest) cover pricing and sale windows, catalog filtering, banner layout and form validation, product form and edit logic, order status transitions, `markOrderPaid` (amount and currency mismatch, idempotency, payment for a cancelled order), the webhook event handler, rate limiting, redirect sanitizing and money helpers. Database calls are mocked. CI runs lint, type checks and tests on every pull request.

Payments and webhooks were also verified with the Stripe CLI and with real test-mode payments on the deployed site. End-to-end browser tests (Playwright) are planned.

## Running locally

Requirements: Node.js, a MongoDB Atlas cluster (a replica set is needed for transactions), a Stripe account in test mode.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run seed                 # sample data (this wipes products, orders and banners)
npm run dev
```

Environment variables:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Atlas connection string, **including the database name** |
| `BETTER_AUTH_SECRET` | Random secret for sessions (`openssl rand -base64 32`) |
| `STRIPE_SECRET_KEY` | Stripe test secret key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the webhook endpoint (`whsec_...`) |
| `NEXT_PUBLIC_APP_URL` | Public URL of the site, no trailing slash |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. Enable Google sign-in |

To receive webhooks locally, run the Stripe CLI in a second terminal and copy the printed `whsec_...` into `.env.local`:

```bash
npm run stripe:listen
```

To create an admin, register on the site first, then run:

```bash
npm run make-admin -- you@example.com
```

Sign out and back in so the new role is picked up.

| Script | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` | ESLint |
| `npm run typecheck` | Route types and `tsc` |
| `npm test` | Vitest |
| `npm run seed` | Reset products, orders and banners to sample data |
| `npm run set-images` | Point products at the photos in `public/products` |
| `npm run make-admin -- <email>` | Grant the admin role |
| `npm run stripe:listen` | Forward Stripe events to localhost |

## How I used AI

I built this project with Claude as a pair-programming assistant, step by step from a plan I wrote, and treated its output as a draft to review, not as finished code.

- **Where I let it generate:** UI scaffolding, boilerplate, form markup, translations, test drafts. The product photos were generated with an image model.
- **Where I reviewed carefully:** payment flow, webhook, stock reservation, authentication and authorization, and database schemas. Anything touching money or access was read line by line and exercised before merging.
- **How I verified:** TypeScript and ESLint, unit tests, `next build` before every merge, real test-mode payments and Stripe CLI event replays.

## Known limitations

- Product images are static files in `public/products`. The admin form accepts image paths but does not upload files; real uploads would need external storage such as Vercel Blob or Cloudinary.
- Development and production currently share one database.
- Only the interface is translated. Product names, descriptions and banner texts are stored in English.
- Refunds are not automated. If a payment arrives for an already cancelled order, the app logs it for a manual refund.
- Abandoned pending orders are released when Stripe reports the session as expired; there is no separate cleanup job.
- Rate limiting covers checkout only. Auth endpoints rely on Better Auth defaults.
- Shipping, taxes and email notifications are out of scope. Stripe is in test mode.
