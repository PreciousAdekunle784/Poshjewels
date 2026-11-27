# Posh Jewel

Online jewellery store for Posh Jewel: a storefront with catalogue, bag, wishlist, checkout and customer accounts, plus an admin dashboard for running the shop without touching code.

Built with Next.js 16 (App Router, Server Actions), SQLite/libSQL through Drizzle ORM, and Tailwind CSS 4.

## Quick start

```bash
npm install
cp .env.example .env        # then set SESSION_SECRET to a long random string
npm run db:setup            # apply migrations, add starter content and sample products
npm run admin:create -- you@example.com "a-strong-password" "Your Name"
npm run dev                 # http://localhost:3000  ·  admin at /admin
```

Schema changes: edit `src/db/schema.ts`, run `npm run db:generate`, commit the new file in `drizzle/`. It is applied automatically on the next deploy.

## What's in the store

| Area | What works |
| --- | --- |
| Homepage | Announcement bar, hero, shop-by-category mosaic, Just arrived, featured collection, The Posh favourites, brand story, reviews (only when approved reviews are featured), FAQ, newsletter. All copy and photos are editable in **Admin → Homepage**. |
| Catalogue | `/shop`, `/shop/<category>`, `/collections/<slug>`, `/search`. Category, price-range and in-stock filters, sorting, pagination. |
| Product pages | Image gallery (swipe on mobile), options such as finish or ring size with their own stock and price, quantity, stock status, delivery info, approved reviews, review form, related pieces, Product JSON-LD. |
| Bag & wishlist | Bag drawer and `/cart`; wishlist at `/wishlist`. Both are kept on the shopper's device. Prices and stock are re-checked against the database whenever the bag opens. |
| Checkout | Totals, delivery fees and stock are recalculated on the server. Stock is reserved atomically, so the last piece can't be sold twice. Pay by Paystack (when configured) or direct bank transfer. |
| Orders | Confirmation page with bank details or Paystack status. Signed-in customers see their orders under `/account`. |
| Admin `/admin` | Overview with a launch checklist, low stock and latest orders. Orders (filter, search, mark paid/shipped, cancel with automatic restock). Products (photo upload, reordering, options, stock, flags, collections), categories, collections, homepage content, announcement, contact details, delivery fees, bank details, pages and policies, FAQ, review moderation, contact messages, newsletter subscribers with CSV export. |

## Sample content: replace before launch

The seed creates **36 sample products** (`is_demo`). Their photos come from Unsplash (see `public/demo/CREDITS.md`). Their names, prices and stock levels are placeholders. Each sample product page says so.

- Edit a sample product and save: it becomes a real product.
- Or use **Admin → Products → Remove sample products** once your own pieces are in.
- Category photos, hero, featured and brand-story photos are also placeholders. Replace them in **Admin → Categories** and **Admin → Homepage**.

The **Before you launch** checklist on the admin overview tracks what's left: sample products, Paystack, bank details and contact details. The policy pages (shipping, returns, privacy, terms), the FAQ answers and the delivery fees (₦3,000 Lagos / ₦6,000 elsewhere) are drafts. Check them against how you actually run the business.

## Payments

**Bank transfer** works out of the box. Add your bank name, account name and 10-digit account number in **Admin → Store settings → Payments**. Bank-transfer orders reserve their stock until you mark them paid or cancel them.

**Paystack (card, bank, USSD)** is offered at checkout only when `PAYSTACK_SECRET_KEY` is set.

1. Add `PAYSTACK_SECRET_KEY` (use `sk_test_…` first) to the server environment and set `NEXT_PUBLIC_SITE_URL` to your live URL.
2. In the Paystack dashboard, set the webhook URL to `https://<your-domain>/api/paystack/webhook`.
3. Place a test order with a Paystack test card before switching to the live key.

An order is only marked paid after the server confirms the transaction with Paystack's verify API and checks that the amount and currency match. This happens both on the redirect back from Paystack and via the signed webhook, and it is idempotent. Unpaid card checkouts release their stock after 2 hours.

> Paystack has **not** been tested against the live API in this build, because no keys were available. The verification, amount check, idempotency, oversell guard and webhook signature logic are covered by `npm run test:payments` against a mocked Paystack API.

Order emails are **not** sent: no email provider is connected. Customers see everything on their confirmation page, and new orders appear in the dashboard. Connecting a provider such as Resend or Postmark is a small follow-up.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | `file:./data/posh.db` locally. In production, a [Turso](https://turso.tech)/libSQL URL (`TURSO_DATABASE_URL` also works). |
| `DATABASE_AUTH_TOKEN` | Turso token for a remote database (`TURSO_AUTH_TOKEN` also works). |
| `BLOB_READ_WRITE_TOKEN` | Set by connecting a Vercel Blob store. Uploaded photos go there instead of `UPLOAD_DIR`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Creates the first admin during deploy if none exists. |
| `SESSION_SECRET` | Signs login cookies. **Required** in production: 32+ random characters. |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for SEO metadata, sitemap and the Paystack callback. On Vercel it defaults to the production domain. |
| `PAYSTACK_SECRET_KEY` | Enables card payments. |
| `UPLOAD_DIR` | Where uploaded photos are stored (default `./uploads`). |

## Deploying to Vercel

**It deploys with no setup at all.** Import the repository on Vercel (Add New → Project → `Poshjewels`) and deploy. The build runs `npm run vercel-build`, which prepares the database and then builds the site.

**Without a database connected, the store runs on temporary storage.** Browsing, the bag, checkout, accounts and the admin all work. But Vercel has no permanent disk, so product edits, orders, sign-ups and uploaded photos can disappear when the site restarts or redeploys. The admin dashboard shows a notice, and checkout says orders are for testing. Every deploy starts again from the starter content.

**First admin login.** If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are not set, the build generates an admin and prints the login in the build log (Deployments → the deployment → Build Logs, look for `Admin sign-in`). Set the two variables to choose your own. They always win, and the password needs 10+ characters.

**Make it permanent before taking real orders** (about 5 minutes, in the Vercel dashboard):

1. Project → Storage → *Create Database* → **Turso** (Marketplace) → connect it with **both Production and Preview** ticked. A custom variable prefix is fine. It must be Turso: Postgres stores (Neon, Supabase) won't work.
2. Project → Storage → *Create* → **Blob** → connect it the same way, for product photos.
3. Settings → Environment Variables: `SESSION_SECRET` (32+ random characters; without it a new one is generated every deploy and everyone is signed out), `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Optional: `NEXT_PUBLIC_SITE_URL`, `PAYSTACK_SECRET_KEY`.
4. Redeploy. The build log shows `[db] migrations applied (libsql://…)` and, the first time, the starter content being added. The temporary-storage notice disappears from the admin.

After that, every push to `main` deploys automatically, and database changes in `drizzle/` are applied during the build.

**Other hosts.** Any Node host works. With a persistent disk, keep `data/` and `uploads/` on it and run `npm ci && npm run db:setup && npm run build && npm start`.

## Project layout

```
src/app/(store)      storefront pages
src/app/admin        dashboard (every page and action checks for an admin session)
src/app/actions      server actions for cart, checkout, auth and forms
src/app/api/paystack payment callback and webhook
src/components       UI components (home, catalog, product, cart, layout, admin)
src/db/schema.ts     database schema
src/lib              catalogue queries, orders, payments, settings, auth, uploads
scripts/             seed and admin-creation scripts
tests/               payment verification tests
```

## Design system

**Type.** Imbue, a condensed, high-contrast didone from the fashion-masthead tradition, is the display face. It sets the wordmark, headlines, section titles, the Shop menu, product titles and, at its small optical sizes, the small capitals labels, like engraved hallmarks. Familjen Grotesk sets everything people read or use: navigation, product names, prices (tabular figures), body copy and buttons. Its ink traps and distinctive *g* and *y* give it character while staying very legible. Emphasis is *weight contrast within Imbue*, not italics. Wrap a word in `*asterisks*` in the admin and it is set in the hairline weight ("The art of wearing *beauty*.").

**Wordmark.** "Posh" in heavy Imbue, "Jewel" in the hairline weight, mixed case, with no ornament. It uses the same weight contrast as the headlines.

**Navigation.**
- *Cover masthead.* On the homepage the wordmark is set at magazine-cover scale, and scrolling physically shrinks it into the header logo. This uses a CSS scroll-driven animation tied to scroll position, with no scroll listener; where unsupported, an IntersectionObserver flag snaps it instead. Inner pages use a smaller masthead that folds the same way.
- *Layout.* The wordmark is anchored left; a short primary list ("Shop", "New in", "Collections", "About") sits off-centre on its baseline, and the utilities are words, not icons ("Search", "Account", "Wishlist", "Bag").
- *Shop menu, "the velvet tray".* Opening Shop turns the header and panel deep cocoa, like jewellery laid on a dark display tray. Category names are set large in ivory with item counts; the photograph wipes across to follow the name you hover or focus (arrow keys work too). Three pieces from that category sit beneath as a direct way in, with collections and help links underneath. The masthead folds first, so the panel always opens under the compact bar.
- *Mobile.* The same tray: the sheet lifts open under the header, so the wordmark, Close and Bag never move. It has search, swipeable photograph cards for categories, edit chips and quieter links.

**Calls to action.** One family, with different jobs:
- *Editorial primary* (`<FrameCta>`): at rest only four corner marks, like the mount around a photograph. On hover the hairlines draw out until the frame closes, and the arrow lengthens. Used in the hero, the featured edit and the brand story.
- *Commerce* (`btn btn-solid`, used for Add to bag and checkout): solid ink, label left and a drawn hairline arrow right. On hover a bone layer sweeps across and the label turns to ink.
- *Editorial link* (`<CtaLink>`): a short hairline under the words grows to full width while an arrow slides in.
- *Add to bag* (product page): label and running total separated by a hairline, like a price tag.
- *Product cards:* an add strip unveils from the base of the photograph on hover; touch screens get a small plus.
- *Forms:* full-width; a champagne hairline runs along the base while the request is pending.
- *Navigation:* sentence case; a small "facet" (a rotated square, the brand's only ornament) marks hover and the current page.

**Motion.** One verb, *unveil*: a clip-path lift, like opening a jewellery-box lid. Two easings: silk for arrivals, swift for departures.
- *Hero:* the photograph unveils and settles, then the headline rises word by word through a mask. This is CSS only and plays once.
- *Scroll:* section titles, key photographs and product rows reveal once. One shared IntersectionObserver unobserves each element after it reveals. The cover masthead shrinks with scroll position, and the hero photograph drifts slightly slower than the page. Both are CSS scroll-driven and skipped when reduced motion is on.
- *Product cards:* the second photograph wipes up on hover.
- *Page transitions:* pages crossfade through React `<ViewTransition>`, and the clicked product photograph morphs into the product page's main image. The header stays anchored.
- *Performance:* everything animates transform, opacity or clip-path. Reduced motion shows everything instantly, and without JavaScript nothing is hidden. No animation libraries were added.

**Colour.** Ivory `#F5EFE6`, bone `#EAE1D3`, espresso `#1F1813`, cocoa `#3A2B23`, and champagne `#A68A5B` used only for small accents. The swing tags on the category photographs remain.
