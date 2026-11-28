# POSH JEWEL — storefront

The storefront for POSH JEWEL: jewellery, hair and wristwatches, for the UK market (GBP).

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
| Homepage, department and category pages with filters (availability, price) and sorting, new arrivals, product pages with multi-option variants and quantity, search (also matches specifications such as "body wave"), wishlist, bag (saved on the device), About, Contact, Delivery, Returns, Privacy, Terms, 404, sitemap and robots | **Checkout and payments.** The checkout button is visibly disabled with an explanation. There is no fake payment flow. |
| Desktop mega-menus, mobile departments menu, fixed mobile bottom navigation (Home, Search, Cart, Profile) with live cart count and active state | **Customer accounts.** The Profile page says accounts open with the store. |
| Newsletter form with validation (footer) | **Newsletter storage.** It only reports success when `NEWSLETTER_WEBHOOK_URL` is set; otherwise it says sign-ups aren't connected yet. |
| Development catalogue (26 sample products) | **Real products, prices and photography.** See below. |
| Region shown as United Kingdom · £ GBP | **Other countries and currencies.** The region is shown as text, not a selector, until the backend supports more than one. |
| | **Delivery and returns policies, contact details, social links, payment methods.** Pages say "to be confirmed"; the footer hides anything not configured in `src/content/site.ts`. |

## Sample data and temporary photography

- `src/lib/commerce/dev-data.ts` holds **development data, not real products**. Every product is flagged `isPlaceholder: true`. Its product page says it's a development sample, it is `noindex`, it's left out of the sitemap and it gets no product structured data. Names, prices, options, specifications and in-stock/sold-out states are illustrative. Stock quantities are never shown.
- **Photography is temporary stock photography** from Unsplash, chosen to match each category. It doesn't show POSH JEWEL products, and a preview-store notice sits in the footer. Every image is listed in [`TEMP-PHOTOGRAPHY.md`](TEMP-PHOTOGRAPHY.md). Photos showing third-party brand names were rejected, so four watches still use marked placeholders that carry a shot brief.
- To use brand photography, set `src` on the image asset (a file in `/public` or a host listed in `NEXT_PUBLIC_IMAGE_HOSTS`). `object-position` can be set per image with `position`. Images are always cropped with `object-fit: cover`, never stretched.
- **Logo:** set `site.logo.src` (for example `/brand/logo.svg`) in `src/content/site.ts` to replace the typographic wordmark everywhere.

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

## Homepage art direction

One shopping journey in three numbered chapters, each with its own composition and ground, so no layout repeats:

1. **Hero:** the offer ("Jewellery · Hair · Wristwatches"), the headline and the main action, all in the first screen.
   - Phones: the headline and button sit on the photograph, with a row of department links beneath.
   - Desktop: the photograph at the left; at the right, an ivory panel with an index of the three departments.
2. **01 Jewellery** on white: a category grid with necklaces featured.
3. **New arrivals** on ivory.
4. **02 Hair** on charcoal: the categories as an editorial index beside a portrait.
5. **Best sellers** on white.
6. **03 Wristwatches** on obsidian: women's and men's shopping paths.
7. **Brand story** on ivory, then the footer.

The homepage rails show only photographed products. The Instagram gallery appears only once `site.instagram.handle` is set, and announcement messages state practical information only. Section copy lives in `site.departments` in `src/content/site.ts`.

## Design system

- **Colours:** obsidian `#090909`, charcoal `#171717`, champagne gold `#C6A45C`, warm ivory `#F5F1E8` and white, plus `stone` for secondary text and `line` for hairlines. Gold is an accent only (rules, the sale label, small dots, text on dark). There are no gradients or glows.
- **Type:** Cormorant Garamond at regular weight for headlines, in sentence case with italics used selectively (write `*word*` in content). Eyebrows are small serif italics. DM Sans carries navigation, product names, prices (tabular figures), buttons and forms. Capitals are kept for the wordmark and tiny badges.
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
