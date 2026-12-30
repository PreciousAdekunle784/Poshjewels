# POSH JEWELS: storefront and store administration

The online store for POSH JEWELS (*Your Beauty, Our Pride*): jewellery, hair and wristwatches, for the UK market (GBP). It also includes a private administration dashboard at `/admin` for running the shop.

**Stack**
- Next.js 16 (App Router), TypeScript and Tailwind CSS 4.
- Postgres through Drizzle ORM: Supabase in production, an embedded PGlite database locally.
- Product photos are stored in the same database, so there is no separate file storage to set up.
- Flutterwave for payments and Resend for email.
- No animation library: motion is plain CSS.

```bash
npm install
cp .env.example .env    # fill in what you have; everything is optional locally
npm run dev             # migrates + seeds the local database, then http://localhost:3000
npm run build           # migrates + seeds DATABASE_URL, then a production build
npm run typecheck
```

Database commands:

| Command | What it does |
| --- | --- |
| `npm run db:migrate` | Apply the migrations in `drizzle/`. |
| `npm run db:generate` | Create a new migration after changing `src/db/schema.ts`. |
| `npm run db:seed` | Create the departments and categories (only when there are none). |
| `npm run db:seed -- --samples` | Also import the 26 development sample products (marked "Sample"). |

## What works, and what needs credentials

Everything below is built and tested end to end. Three parts depend on accounts only the business can open. Without them, the site says so honestly and never pretends.

| Area | Status |
| --- | --- |
| Storefront | Catalogue, filters, search, product options, bag, wishlist, all content pages. Everything is read from the database. |
| Checkout | Home delivery (address plus an optional nearest bus stop) or collection from an admin-listed bus stop, delivery options from the admin's shipping zones, coupon codes and a server-calculated total. Stock is held for 30 minutes while the customer pays. |
| **Payments** | **Needs `FLW_SECRET_KEY` and `FLW_SECRET_HASH`.** Until they are set, checkout says online payments aren't connected yet, and orders can't be placed. In local development, `PAYMENTS_SANDBOX=1` turns on a clearly labelled test page, which is ignored on a Vercel production deployment. |
| **Order emails** | **Needs `RESEND_API_KEY` and `EMAIL_FROM`.** Without them, nothing is sent, and the admin shows each message as "not sent: email not set up". Delivery is never simulated. |
| Photos | Uploaded in the admin and stored in the database. Photos straight from a phone are fine: large ones are shrunk in the browser before upload, turned the right way up, and saved as WebP (at most 2000px). The website serves each photo at the size the screen needs. |
| Admin dashboard | All modules are listed below. |
| Customer accounts | None. Each customer gets a private order page by link and email, and is recorded in the admin's customer list. |

## Going live (Vercel + Supabase + Flutterwave + Resend)

1. **Database (Supabase).**
   - At [supabase.com](https://supabase.com), create a **new** project just for POSH JEWELS (don't reuse another shop's project). Choose the **London** region (the website runs in London too), and keep the database password it asks you for.
   - In the project, click **Connect**, open **Transaction pooler**, and copy the connection string. It starts with `postgresql://postgres.` and ends in `:6543/postgres`.
   - Replace `[YOUR-PASSWORD]` in it with your database password (forgotten it? Project Settings → Database → Reset database password).
   - In Vercel → Settings → Environment Variables, add it as `DATABASE_URL`, then redeploy.
   - Optional: to create the tables yourself before the first deploy, open Supabase → **SQL Editor** → **New query**, paste the whole of [`supabase/setup.sql`](supabase/setup.sql) and click **Run**. It stops without changing anything if the project already has the store tables. After changing `src/db/schema.ts` and generating a migration, refresh it with `npm run db:supabase-sql`.
   - Each deploy creates the tables, the departments and categories automatically, and locks the tables so Supabase's public API keys can't read them. Product photos are kept in the same database.
   - Admin → Settings → Payments & integrations shows whether the database is connected, how many photos are stored and how much space is used (Supabase's free plan includes 500 MB).
   - If a deploy fails at the database step, the build log says why in plain words (for example a wrong password or a leftover `[YOUR-PASSWORD]`).
   - The connection is always encrypted. Setting `DATABASE_SSL=verify` also checks the database's certificate.
2. **Admin password.**
   - Set `ADMIN_PASSWORD` to a password of at least 10 characters, and redeploy.
   - Open `https://<your-domain>/admin`, type the password, and you're in. Admin sign-in stays switched off until the password is set.
   - To change it, change `ADMIN_PASSWORD` and redeploy. Everyone signed in with the old password is signed out.
3. **Payments (Flutterwave, GBP).**
   - In the Flutterwave dashboard, enable GBP collection.
   - Copy the secret key into `FLW_SECRET_KEY`. Use the test key `FLWSECK_TEST-…` until you are ready to take real money.
   - Under *Webhooks*, set the URL to `https://<your-domain>/api/webhooks/flutterwave`, choose a secret hash, and set the same value as `FLW_SECRET_HASH`.
   - Admin → Settings → Payments shows whether payments are live, in test mode or off.
4. **Email (Resend).**
   - Verify your domain in Resend.
   - Set `RESEND_API_KEY`, and set `EMAIL_FROM` (for example `POSH JEWELS <orders@yourdomain.co.uk>`).
   - Optionally set `EMAIL_REPLY_TO`.
   - Send a test from an email template in Admin → Settings → Notifications.
5. **Housekeeping.**
   - Set `CRON_SECRET`. The daily job in `vercel.json` then releases stock held by abandoned checkouts. Stock is also released whenever a shopper reaches checkout, and checkout waits for any held stock first.
   - Set `NEXT_SITE_URL` to the shop's address, for example `https://www.poshjewels.co.uk` (or the `…vercel.app` address until you have a domain), then redeploy.
6. **Before launch.**
   - Add the real products in Admin → Products.
   - Set up delivery zones and rates in Shipping, and fill in store details in Settings.
   - Edit and publish website content.
   - If sample products were imported, remove them with **Products → Delete all samples**.

## Admin dashboard (`/admin`)

**Access and security**
- Sign in at `/admin` with the one admin password (`ADMIN_PASSWORD`). There are no usernames, setup steps or default credentials.
- Signed-out visitors are sent to the sign-in page, and every admin page, action and export checks the session on the server.
- Admin pages are `noindex`, never cached and can't be framed.
- Sessions are random tokens, stored only as hashes, in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. They last 12 hours, or 30 days with "keep me signed in".
- Sign-in pauses for 15 minutes after 10 wrong passwords from one address, or 100 in total.
- Changing `ADMIN_PASSWORD` signs out every session opened with the old one.
- Every change and sign-in is written to the activity log (Settings → Activity log).

**Modules**
- **Overview:** revenue, orders, pending and completed orders, customers, products in stock, low stock and failed payments.
  - Revenue chart: today, 7 or 30 days, or 12 months.
  - Comparison with the previous period.
  - Recent orders and payments, best sellers, latest customers and the low-stock list.
- **Products:**
  - Create, edit, duplicate, publish or unpublish, archive and delete.
  - Option-based variants, each with its own price, sale price, SKU, stock and low-stock threshold.
  - Several images, reordered with arrow buttons; the first is the main image.
  - Merchandising flags and categories.
  - Search, filters, sorting and bulk actions.
  - Sales performance for each product.
- **Inventory:**
  - Stock levels and adjustments, with a reason recorded for each.
  - A full history of stock movements.
  - Stock is held at checkout and deducted exactly once when payment is verified, even if confirmations arrive twice at the same moment. It is never oversold.
  - Restocking on cancellation or refund follows the policy set in Settings.
- **Orders:**
  - Filters, search and CSV export.
  - Order detail with timeline and internal notes.
  - Statuses: New → Processing → Ready for dispatch → Shipped (with carrier and tracking) → Delivered, or Cancelled. Refunded is a payment status.
  - The customer is emailed when the order moves to processing, shipped, delivered or cancelled, and when a refund is issued.
  - Printable invoice.
- **Payments:**
  - Every transaction, including failures, comes from Flutterwave and is verified with Flutterwave's API before an order is marked paid. Webhooks are signature-checked and processed only once.
  - Full and partial refunds go through Flutterwave.
  - Discrepancies (wrong amount or currency) are flagged, not accepted.
  - Manual reconciliation, for example a bank transfer, needs a reference and an explicit confirmation, and is recorded in the activity log.
- **Customers:** created from orders. Order history, lifetime value, internal notes and CSV export.
- **Coupons:**
  - Percentage, fixed amount or free delivery.
  - Minimum spend, start and end dates, total and per-customer limits.
  - Restricted to selected products or categories.
  - Validated on the server at checkout and when the order is placed.
- **Shipping:**
  - Zones by country, Nigerian state and city; the most specific zone applies.
  - Rates, free-delivery thresholds and delivery estimates.
  - **Bus stop collection:** the admin lists popular bus stops (name, town, postcode, where to meet, collection times, charge, free-over amount). At checkout customers choose "Home delivery" or "Collect from a bus stop". Collection orders go New → Preparing → Ready for collection → Collected, and the customer is emailed when the order is ready and again when it has been collected.
  - Home delivery has an optional "Nearest bus stop or landmark" field. It shows on the order, the invoice, the CSV export and the customer's order page.
- **Website content:** announcement bar, hero, homepage sections, promise, Our story, FAQ and contact, each with draft and publish.
- **Reviews:**
  - Customers can review only products from a paid order of theirs, through the link on their order page. Those reviews are marked "verified purchase".
  - Every review waits for moderation before it appears.
- **Reports:** for any date range, with CSV export:
  - Revenue trend, best-selling and slow-moving products, and performance by department.
  - Coupon performance, new and repeat customers, and the payment success rate.
- **Settings:**
  - Store details and logo.
  - Payment status and methods. Secret keys are never shown.
  - Notification recipients and alerts.
  - Email templates, each with a test send.
  - Stock-holding and restock policy.
  - Activity log: every change and sign-in, newest first.
- **Emails** (Resend):
  - To customers: order placed, payment received, payment unsuccessful, processing, shipped, delivered, cancelled and refunded.
  - Admin alerts for new orders and low stock.
  - Password reset.
  - The templates are branded and editable.

## Sample data and temporary photography

- `scripts/sample-catalogue.ts` holds **development data, not real products**. It is imported only with `npm run db:seed -- --samples`.
  - Every imported product is flagged "Sample" in the admin. On the storefront, its page says it is a development sample.
  - Sample products are `noindex` and left out of the sitemap.
  - A notice appears on the products page and in the store footer until the samples are removed.
- **Photography is temporary stock photography** from Unsplash, for the department and category banners and the samples. It doesn't show POSH JEWELS products. Every image is listed in [`TEMP-PHOTOGRAPHY.md`](TEMP-PHOTOGRAPHY.md). Real product photos are uploaded in the admin.
- **Logo:** the RS monogram in `public/brand/logo-mark.png`, cut from the brand card the client supplied, sits with the gold POSH JEWELS wordmark. A logo uploaded in Settings → Store replaces it. **Replace the default with the original vector logo when available.**

## Architecture

```
drizzle/                  SQL migrations (generated from src/db/schema.ts)
scripts/                  migrate (+ table lock-down), seed, sample catalogue
src/db/                   schema + client (Supabase via pg, or PGlite locally); pg-config.mjs holds the connection and SSL rules
src/proxy.ts              guards /admin and /api/admin (no session → sign-in), noindex + no-store headers
src/lib/auth/             admin password, sessions and permission checks
src/lib/server/           server-only domain logic
  checkout.ts             quote + place order (validation, stock hold, coupon, payment link)
  orders.ts               payment confirmation (idempotent), fulfilment, refunds, manual payments, notifications
  inventory.ts            hold / release / commit / restock, adjustments, movement ledger
  payments/               Flutterwave client and payment mode
  email.ts                Resend + branded, editable templates + delivery log
  analytics.ts            dashboard and report queries
  content.ts              draft/publish website content over the defaults in src/content/site.ts
  actions/                server actions for every admin module, each permission-checked and audit-logged
src/lib/commerce/         storefront data provider (database.ts) behind the CommerceProvider interface
src/app/(store)/          storefront, checkout, order pages
src/app/admin/            sign-in and the dashboard modules
src/app/api/              Flutterwave webhook, cron job, admin uploads and CSV exports
src/app/media/            serves photos from the database, resized and cached
src/components/admin/     dashboard UI
```

**Money** is stored as integer pence. **Payments** are confirmed only by `confirmPayment()`, after verification with Flutterwave, from the return page, the webhook or the "check again" button. It locks the order row, so concurrent confirmations deduct stock once.

## Brand identity

From the client's handwritten brand document (December 2026). All brand copy lives in `site.brand` and `site.about` in `src/content/site.ts`, so it reads the same on every page.

- **Positioning:** an online fashion and accessories store, created to serve people who love fashion and glamour, for almost a decade. It sells exquisite jewellery, wristwatches and accessories.
- **Watchword:** **Quality & Durability**, supported by three pillars: Quality, Durability and Love (every customer is family; every purchase is a share of our love).
- **Where it appears:**
  - Hero ("Elegance, made to last.").
  - The promise section on the homepage and on Our story.
  - The promise panel on every product page.
  - The announcement bar, the FAQ, the footer statement and the page metadata.
- **Our story** (`/about`): story, promise, what we offer, why choose us (quality, made to last, everyday style, we listen and improve), customer philosophy ("One big family"), vision (a household name).
- **No unsupported claims:** no awards, certifications, customer numbers, warranties or delivery promises. "Almost a decade" and "made from quality materials" are the client's own statements.

## Homepage art direction

Editorial campaign meets storefront, informed by the two references:
- **HairsbyDinma:** category-led entry points, merchandised New in and Best sellers grids with visible add-to-cart, an editorial banner, and a two-column FAQ.
- **Kemz Cuttings:** clear navigation, visible pricing with sale and availability states, filters and sorting, and mobile shopping. The site itself was offline (it serves a QShop "404"), so its principles were taken from the brief.

Section by section, each with its own composition and ground:
1. **Announcement bar** (black): practical information only.
2. **Header:**
   - Menu and search, the centred wordmark, then account, wishlist and bag.
   - A navigation row beneath: NEW IN · JEWELLERY · HAIR · WATCHES · SALE. On desktop the departments open mega-menus; on phones the row scrolls sideways under the header.
3. **Hero campaign:**
   - Desktop: the photograph on one half, and an ivory panel on the other with "Your style. Your statement." and two actions, *Shop collection* (`/shop`) and *Explore new in*.
   - Phones: the headline and both actions sit on the photograph, inside the first screen.
4. **Shop by category:** three tall campaign cards with live piece counts.
5. **The Jewel Edit** (ivory) and **the Hair Edit** (charcoal, with texture shortcuts): mirrored editorial compositions.
6. **New in** (white) and **best sellers** (ivory):
   - Grids of 4 columns on desktop, 3 on tablets and 2 on phones, each with a "view all" button.
   - Best sellers never repeat New in.
   - Only photographed products appear.
7. **It's all in the details** (obsidian): a portrait with a detail inset.
8. **FAQ:** an exclusive accordion. Answers state only what is true today; see `site.faq`.
9. **Footer:** newsletter, shop, customer care and legal links. Social links and payment methods appear once configured.

The Instagram gallery appears only once `site.instagram.handle` is set. All homepage copy lives in `src/content/site.ts`.

## Design system

- **Colours (from the client's brand guide):**
  - Dark luxury theme: near-black grounds (`deep`, `ground`, `raised`, `smoke`) with warm cream text (`ink`, `muted`).
  - The brand gold `#D4AF37` for primary buttons, accent words, section eyebrows, sale labels and rules; champagne (`#E8D4AE`) for the tagline.
  - Every text pairing meets WCAG AAA contrast (7:1 or better).
  - Tokens live in `src/app/globals.css`.
- **Type:**
  - Campaign titles: Cormorant Garamond in capitals (`.caps`), with one italic accent word (write `*word*` in content).
  - Product names on product pages: Cormorant in sentence case (`.display`).
  - Navigation, buttons, eyebrows and labels: DM Sans in small tracked capitals.
  - Product names in grids, prices (tabular figures) and body copy: DM Sans in sentence case.
- **Layout:** product grids are 2 columns on phones, 3 on tablets and 4 on desktop, with 4:5 images. The header compacts on scroll using a sticky offset and a transform, so nothing below it moves. On phones the bag drawer stops above the bottom navigation, and the filter sheet covers it, so checkout and filter controls are never obstructed.
- **Motion** (CSS only; all of it is off with reduced motion):
  - The hero photograph settles in and the headline rises line by line.
  - Sections rise and images open from an inset frame as they scroll into view. These are CSS scroll-driven animations: no scroll listeners, and nothing is hidden where they're unsupported.
  - Cards swap to a second image on hover.
  - Quick add confirms on the card with a toast, and the wishlist heart pops.
  - Counters pulse on change.
  - The mega-menu unfolds with staggered links; drawers and sheets slide.

## QA

The admin release was tested end to end with Playwright against the **production build** (`npm run build` + `next start`). It started from an empty database, with payments in sandbox mode. The suites pass both on the embedded database and on a real PostgreSQL 16 server, the same engine Supabase runs:

- **First launch:**
  - Admin sign-in is switched off until `ADMIN_PASSWORD` is set, and a wrong password is refused.
  - With no products, the storefront shows honest empty states.
- **Admin:**
  - Every page renders.
  - A product created with an uploaded image and variants goes live; price changes and unpublishing reflect on the website immediately.
- **Checkout:**
  - An admin-created delivery zone (most specific wins) and coupon apply at checkout, with server-calculated totals.
  - The order appears in the dashboard at once, with stock held.
  - Two simultaneous payment confirmations deduct stock exactly once.
  - A declined payment or a cancelled unpaid order releases the hold, and a cancelled order can't be paid.
- **After payment:**
  - Shipping with tracking, partial and full refunds, and restock with stock history.
  - Manual payment needs explicit confirmation and is audit-logged.
- **Content, reviews and records:**
  - Content drafts aren't live until published.
  - Reviews come only from verified purchases and need approval.
  - Customer records, dashboard revenue (net of refunds) and CSV exports.
- **Sign-in:**
  - Repeated wrong passwords pause sign-in for 15 minutes.
  - Changing `ADMIN_PASSWORD` ends open sessions, and logout ends the session.
- **Database and photos (PostgreSQL 16):**
  - Encrypted connections; with `DATABASE_SSL=verify`, an untrusted certificate or the wrong server name is refused.
  - Every table is locked against Supabase's public API roles.
  - A 12 MB sideways phone photo is shrunk, turned upright, stored and served at each requested size.
  - Wrong passwords, a leftover `[YOUR-PASSWORD]`, a web address instead of a connection string, and unreachable servers each give a plain-English message.
  - Not tested from here: a live Supabase project, which this test machine can't reach.
- **Storefront regression:** 70 checks at 1440px desktop and on an emulated iPhone 13.
  - Navigation, filters, option combinations, sold-out states, bag, wishlist, FAQ, checkout links and the sitemap behave as expected.
  - No console errors, and no horizontal overflow on any admin page at phone width.

The real Flutterwave and Resend connections need the business's own keys, so they were not exercised; the code follows Flutterwave's v3 API and Resend's API.
