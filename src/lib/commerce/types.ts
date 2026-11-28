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
};

/** Money in major units (pounds), e.g. 145 → £145. Providers convert from their own format. */
export type Money = { amount: number; currency: "GBP" };

export type Variant = {
  id: string;
  title: string;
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
  variants: Variant[];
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
};

/** What any commerce backend must provide to power the storefront. */
export interface CommerceProvider {
  listDepartments(): Promise<Department[]>;
  getDepartment(handle: string): Promise<Department | null>;
  listProducts(query?: ProductQuery): Promise<Product[]>;
  getProduct(handle: string): Promise<Product | null>;
}
