/**
 * Storefront domain types. Components only ever see these shapes, never a backend's raw API.
 * A provider (development data today, Medusa in the next phase) maps its data into them.
 */

/** Visual tone used for temporary placeholders, matched to each department's art direction. */
export type Tone = "ivory" | "sand" | "charcoal" | "obsidian";

/**
 * An image slot. With `src` it renders the real photograph; without it, a clearly marked
 * temporary placeholder that shows the shot brief, so missing photography is never disguised.
 */
export type ImageAsset = {
  src?: string;
  alt: string;
  /** What this photograph should show, for the photographer and for the placeholder. */
  brief: string;
  /** Intended pixel size of the final asset; also sets the aspect ratio. */
  width: number;
  height: number;
  tone?: Tone;
  /** CSS object-position for the crop, e.g. "70% 40%", so the subject survives each frame's aspect ratio. */
  position?: string;
  /** True for temporary stock photography standing in until brand photography is supplied. */
  temporary?: boolean;
};

/** Money in major units (pounds), e.g. 145 → £145. Providers convert from their own format. */
export type Money = { amount: number; currency: "GBP" };

/** A choice the shopper makes, e.g. { name: "Length", values: ["18 inch", "22 inch"] }. */
export type ProductOption = { name: string; values: string[] };

export type Variant = {
  id: string;
  /** Option values joined for display, e.g. "22 inch / 180%". */
  title: string;
  /** The value chosen for each of the product's options, keyed by option name. */
  options: Record<string, string>;
  sku?: string;
  price: Money;
  /** Original price when the variant is genuinely reduced. */
  compareAtPrice?: Money;
  inStock: boolean;
};

export type ProductTag = "new" | "featured" | "bestseller";

export type Product = {
  id: string;
  handle: string;
  title: string;
  description: string;
  details: string[];
  department: string;
  category: string;
  images: ImageAsset[];
  /** Options in display order; empty for single-variant products. */
  options: ProductOption[];
  variants: Variant[];
  /** Specification rows for the product page (department-specific: lace and density for hair, movement and case for watches). */
  specs: { label: string; value: string }[];
  /** Small gold label on cards, e.g. "New" or "Sale". */
  badge?: string;
  tags: ProductTag[];
  createdAt: string;
  /** True for development sample data that must never be presented as a real product. */
  isPlaceholder: boolean;
};

export type Category = {
  id: string;
  handle: string;
  name: string;
  department: string;
  description: string;
  image: ImageAsset;
};

export type Department = {
  id: string;
  handle: string;
  name: string;
  /** One-line positioning used on campaign tiles and the department page. */
  tagline: string;
  description: string;
  image: ImageAsset;
  categories: Category[];
};

export const SORTS = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;
export type SortKey = keyof typeof SORTS;

export type ProductQuery = {
  department?: string;
  category?: string;
  tag?: ProductTag;
  query?: string;
  sort?: SortKey;
  limit?: number;
  excludeHandle?: string;
  /** Only products genuinely reduced (a variant has a compare-at price). */
  onSale?: boolean;
  /** Only products with at least one variant in stock. */
  inStock?: boolean;
  /** Price bounds in pounds, inclusive, compared against the product's lowest price. */
  minPrice?: number;
  maxPrice?: number;
};

/** What any commerce backend must provide to power the storefront. */
export interface CommerceProvider {
  listDepartments(): Promise<Department[]>;
  getDepartment(handle: string): Promise<Department | null>;
  listProducts(query?: ProductQuery): Promise<Product[]>;
  getProduct(handle: string): Promise<Product | null>;
}
