# POSH JEWELS — storefront

The storefront for POSH JEWELS (*Your Beauty, Our Pride*): jewellery, hair and wristwatches, for the UK market (GBP).

Built with Next.js 16 (App Router), TypeScript and Tailwind CSS 4. No database in this phase. Product data comes through a provider interface, so the Medusa backend (PostgreSQL, Stripe) can be connected in the next phase without changing pages or components. No animation library is used: motion is plain CSS.

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck
```

## What is real and what is not yet

| Works now | Not connected yet |
| --- | --- |
| Homepage, the whole collection (`/shop`), sale (`/sale`, only genuinely reduced products), department and category pages with campaign banners, filters (availability, price) and sorting, new arrivals, product pages with multi-option variants and quantity, search with filters and sorting (also matches specifications such as "body wave"), wishlist, bag (saved on the device), About, Contact, Delivery, Returns, Privacy, Terms, 404, sitemap and robots | **Checkout and payments.** The checkout button is visibly disabled with an explanation. There is no fake payment flow. |
| Desktop mega-menus, mobile departments menu, fixed mobile bottom navigation (Home, Search, Cart, Profile) with live cart count and active state | **Customer accounts.** The Profile page says accounts open with the store. |
| Newsletter form with validation (footer) | **Newsletter storage.** It only reports success when `NEWSLETTER_WEBHOOK_URL` is set; otherwise it says sign-ups aren't connected yet. |
| Development catalogue (26 sample products) | **Real products, prices and photography.** See below. |
| Region shown as United Kingdom · £ GBP | **Other countries and currencies.** The region is shown as text, not a selector, until the backend supports more than one. |
| | **Delivery and returns policies, contact details, social links, payment methods.** Pages say "to be confirmed"; the footer hides anything not configured in `src/content/site.ts`. |

## Sample data and temporary photography

- `src/lib/commerce/dev-data.ts` holds **development data, not real products**. Every product is flagged `isPlaceholder: true`. Its product page says it's a development sample, it is `noindex`, it's left out of the sitemap and it gets no product structured data. Names, prices, options, specifications and in-stock/sold-out states are illustrative. Stock quantities are never shown.
- **Photography is temporary stock photography** from Unsplash, chosen to match each category. It doesn't show POSH JEWEL products, and a preview-store notice sits in the footer. Every image is listed in [`TEMP-PHOTOGRAPHY.md`](TEMP-PHOTOGRAPHY.md). Photos showing third-party brand names were rejected, so four watches still use marked placeholders that carry a shot brief.
- To use brand photography, set `src` on the image asset (a file in `/public` or a host listed in `NEXT_PUBLIC_IMAGE_HOSTS`). `object-position` can be set per image with `position`. Images are always cropped with `object-fit: cover`, never stretched.
- **Logo:** the RS monogram in `public/brand/logo-mark.png`, cut from the brand card the client supplied, sits with the gold POSH JEWELS wordmark (`components/ui/logo.tsx`). The site icons (`src/app/icon.png`, `apple-icon.png`) are made from it. **Replace these with the original vector logo when available:** the cut-out is a raster taken from a phone screenshot.

## Architecture

```
src/lib/commerce/
  types.ts         domain types (Product with options + variants + specs, Category, Department, Money in GBP) + CommerceProvider
  index.ts         `commerce`: selects the provider from COMMERCE_PROVIDER
  development.ts   provider serving the sample catalogue (filters: department, category, tag, query, in stock, price)
  dev-data.ts      the sample catalogue
src/lib/temp-photo.ts   temporary stock photos + their next/image loader (delete when replaced)
src/lib/params.ts       sort/filter URL parameters
src/content/site.ts     announcement, region, logo, homepage copy and imagery, footer settings
src/components/
  layout/   announcement bar, header, mega-menu, mobile menu, bottom nav, bag drawer, toast, footer, newsletter form
  home/     homepage sections (hero with department index, jewellery/hair/watch chapters, new arrivals, brand story, Instagram), best-sellers rail
  product/  product card, grid, gallery, purchase panel
  catalog/  catalogue view, filter control, sort control, search box
  ui/       BrandImage, Logo, icons, section header, info page
  state/    bag, wishlist and toasts (client, localStorage)
src/app/(store)/   pages; src/app/api/newsletter/ the newsletter endpoint; sitemap.ts, robots.ts
```

**Connecting Medusa (next phase):** add `src/lib/commerce/medusa.ts` implementing `CommerceProvider`, mapping Medusa products, options, variants (with their option values), prices and categories to the types in `types.ts`. Then select it with `COMMERCE_PROVIDER=medusa`. The bag in `components/state/store-state.tsx` moves to a server-side cart with the same hook API.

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

Phase 2 was checked against the production build at 1440px desktop and on an emulated iPhone 13:
- every route returns 200 (and unknown routes 404);
- filters, sorting, mega-menus, quick add, option combinations and sold-out states, quantity, bag, wishlist and toasts behave as expected;
- on phones, the bottom navigation never covers bag or filter controls;
- reduced-motion rendering is correct, and there's no horizontal overflow and no console errors.
