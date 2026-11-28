# POSH JEWEL — storefront (phase 1)

The frontend foundation for POSH JEWEL: jewellery, hair and wristwatches, for the UK market (GBP).

Built with Next.js 16 (App Router), TypeScript and Tailwind CSS 4. No database in this phase. Product data comes through a provider interface, so the Medusa backend (PostgreSQL, Stripe) can be connected in the next phase without changing pages or components.

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:3000
npm run build      # production build
```

## What is real and what is not yet

| Works now | Not built yet (next phase) |
| --- | --- |
| Homepage (13 sections), department and category pages with sorting, new arrivals, product pages with options, search, wishlist, bag (saved on the device), About, 404 | **Checkout and payments.** The checkout button is visibly disabled with an explanation. There is no fake payment flow. |
| Desktop mega-menus, mobile departments menu, fixed mobile bottom navigation (Home, Search, Cart, Profile) | **Customer accounts.** The Profile page says accounts open with the store. |
| Newsletter form with validation | **Newsletter storage.** The form only reports success when `NEWSLETTER_WEBHOOK_URL` is set. Otherwise it says sign-ups aren't connected yet. |
| Development catalogue (24 sample products) | **Real products and photography.** See below. |

## Sample data and temporary images

- `src/lib/commerce/dev-data.ts` holds **development data, not real products**. Every product is flagged `isPlaceholder: true`, and its product page says it's a development sample. Names and prices are illustrative.
- **No photography has been invented.** Every image slot is an `ImageAsset` with a **shot brief** and target pixel size. Until a real `src` is added, `BrandImage` renders a marked "Temporary image" placeholder that shows the brief. The placeholders double as a shot list for the photographer.
- To use a real photograph, add `src` to the asset (a file in `/public` or a host listed in `NEXT_PUBLIC_IMAGE_HOSTS`). It is then served by `next/image`, optimised, lazy-loaded below the fold, and always cropped with `object-fit: cover`, never stretched.
- The logo is currently the typographic wordmark `POSH JEWEL` (`.wordmark` in `globals.css`). Replace it when the official logo is supplied.

## Architecture

```
src/lib/commerce/
  types.ts         domain types (Product, Variant, Category, Department, Money in GBP) + CommerceProvider interface
  index.ts         `commerce` — selects the provider from COMMERCE_PROVIDER
  development.ts   provider serving the sample catalogue
  dev-data.ts      the sample catalogue (departments, categories, products)
src/content/site.ts   homepage copy and campaign image slots (separate from components)
src/components/
  layout/          announcement bar, header, mega-menu, mobile menu, bottom nav, bag drawer, footer, newsletter form
  home/            homepage sections, category tabs, best-sellers rail
  product/         product card, grid, purchase panel
  catalog/         shared catalogue view, sort control, search box
  ui/              BrandImage, icons, section header
  state/           bag + wishlist (client, localStorage)
src/app/(store)/   pages; src/app/api/newsletter/ the newsletter endpoint
```

**Connecting Medusa (next phase):** add `src/lib/commerce/medusa.ts` implementing `CommerceProvider`, mapping Medusa products, variants, prices and categories to the types in `types.ts`. Then select it in `index.ts` with `COMMERCE_PROVIDER=medusa`. The bag in `components/state/store-state.tsx` moves to a server-side cart with the same hook API. Departments and categories are data, not code, so they stay configurable from the commerce admin.

## Design system

- **Colours:** obsidian `#090909`, charcoal `#171717`, champagne gold `#C6A45C`, warm ivory `#F5F1E8` and white, plus two derived tones: `stone` for secondary text and `line` for hairlines. Gold is used for rules, label fills and text on dark backgrounds only, never small text on light backgrounds, where its contrast is too low.
- **Type:** Cormorant Garamond for editorial headlines and collection titles (sentence case, italic for emphasis: write `*word*` in `content/site.ts`). DM Sans for navigation, product names, prices (tabular figures), descriptions, buttons, forms and filters. The wordmark is Cormorant in spaced capitals.
- **Layout:** product grids are 2 columns on phones, 3 on tablets and 4 on desktop, with 4:5 product images throughout. Mobile has a fixed bottom navigation that respects the device safe area; the page reserves matching space so it never covers content.
- **Motion:** restrained: slow image zoom on hover, a wipe on button hover, gentle menu and drawer transitions. All of it is off when the visitor prefers reduced motion.

## Design reference

The brief's reference, kemzcuttings.com, was offline when this phase was built (its platform serves a "page not found" screen). The principles listed in the brief were followed: image-led cards, large campaign banners, organised collections, a two-column mobile grid, simple sort and filter, and easy access to bag and profile.
