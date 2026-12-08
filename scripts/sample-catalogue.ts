/**
 * DEVELOPMENT DATA — NOT REAL PRODUCTS.
 *
 * A sample catalogue so the storefront can be designed and tested before the commerce backend
 * is connected. Every product has `isPlaceholder: true`; names, prices, options, specifications and
 * availability are illustrative.
 *
 * Photography: where a slot has a `src`, it is TEMPORARY stock photography from Unsplash
 * (images.unsplash.com, Unsplash Licence), chosen to match the category, and listed in
 * TEMP-PHOTOGRAPHY.md. It does not show POSH JEWELS products. Photos showing third-party watch
 * branding were deliberately not used, so some slots remain marked placeholders with a shot brief.
 * Replace all of this with real data and brand photography from the commerce backend.
 */
import type { Category, Department, ImageAsset, Product, ProductOption, ProductTag, Tone, Variant } from "../src/lib/commerce/types";
import { stock } from "../src/lib/temp-photo";

/** Marked placeholder carrying a shot brief, for slots with no suitable photograph yet. */
const slot = (brief: string, tone: Tone, alt: string, width = 1600, height = 2000): ImageAsset => ({ brief, tone, alt, width, height });
const gbp = (amount: number) => ({ amount, currency: "GBP" as const });

const cat = (department: string, handle: string, name: string, description: string, image: ImageAsset): Category => ({
  id: `cat_${department}_${handle}`,
  handle,
  name,
  department,
  description,
  image,
});

export const DEPARTMENTS: Department[] = [
  {
    id: "dept_jewellery",
    handle: "jewellery",
    name: "Jewellery",
    tagline: "Exquisite pieces, made to last",
    description: "Necklaces, earrings, bangles, rings and simple sets, carefully selected for quality and made to be worn every day.",
    image: stock("1620656798579-1984d9e87df7", "Model in a black top touching a fine gold necklace", 1600, 2000, "60% 40%"),
    categories: [
      cat("jewellery", "necklaces", "Necklaces", "Chains, pendants and layering pieces.", stock("1601821765780-754fa98637c1", "Layered gold necklaces worn with a white shirt", 1000, 1250)),
      cat("jewellery", "earrings", "Earrings", "Hoops, studs and drops.", stock("1600721391776-b5cd0e0048f9", "Model fastening a hoop earring", 1000, 1250)),
      cat("jewellery", "rings", "Rings", "Stacks, stones and statement rings.", stock("1608042314453-ae338d80c427", "Gold rings with coloured stones on a pebble", 1000, 1250)),
      cat("jewellery", "bracelets", "Bangles & bracelets", "Bangles, chains and tennis bracelets.", stock("1596944924616-7b38e7cfac36", "Hands wearing fine gold bracelets and rings", 1000, 1250)),
      cat("jewellery", "sets", "Jewellery sets", "Simple, matched sets, ready to wear or gift.", stock("1603974372039-adc49044b6bd", "Gold jewellery laid on an open book beside a mirror", 1000, 1250)),
    ],
  },
  {
    id: "dept_hair",
    handle: "hair",
    name: "Hair",
    tagline: "Texture, worn with confidence",
    description: "Wigs, bundles, closures and frontals in natural textures and lengths, chosen for quality.",
    image: stock("1589156229687-496a31ad1d1f", "Model with voluminous natural curls in a white top", 1600, 2000, "50% 25%"),
    categories: [
      cat("hair", "wigs", "Wigs", "Lace front, HD lace and glueless wigs.", stock("1595959183082-7b570b7e08e2", "Long hair moving in the sea breeze", 1000, 1250, "60% 50%")),
      cat("hair", "bundles", "Hair bundles", "Bundles in natural textures.", stock("1522337360788-8b13dee7a37e", "Long wavy hair seen from behind", 1000, 1250)),
      cat("hair", "closures", "Closures", "Lace closures for a seamless part.", stock("1519699047748-de8e457a634e", "Model with full kinky curly hair", 1000, 1250)),
      cat("hair", "frontals", "Frontals", "Ear-to-ear lace frontals.", stock("1620122303020-87ec826cf70d", "Sleek hairline and bun, black and white portrait", 1000, 1250)),
      cat("hair", "other", "Care & accessories", "Care products and styling tools.", stock("1560869713-7d0a29430803", "Hair being curled with a curling tong", 1000, 1250)),
    ],
  },
  {
    id: "dept_wristwatches",
    handle: "wristwatches",
    name: "Wristwatches",
    tagline: "Timeless style, built to last",
    description: "Watches for women and men, from slim dress watches to everyday steel, chosen for quality and durability.",
    image: stock("1517463700628-5103184eac47", "Wrist wearing a watch, trailing through the sea", 1600, 2000, "50% 40%"),
    categories: [
      cat("wristwatches", "womens", "Women's watches", "Slim cases and refined straps.", stock("1524592094714-0f0654e20314", "Rose-gold watch with a white dial held between fingers", 1000, 1250, "58% 50%")),
      cat("wristwatches", "mens", "Men's watches", "Chronographs, steel and leather.", stock("1533139502658-0198f920d8e8", "Steel watch on a rock at sunset", 1000, 1250)),
      cat("wristwatches", "other", "Other watches", "Unisex and further collections.", stock("1495856458515-0637185db551", "Watch with a tan strap resting on a rock above a valley", 1000, 1250, "55% 60%")),
    ],
  },
];

type Photo = { id: string; position?: string };
type Seed = {
  handle: string;
  title: string;
  department: string;
  category: string;
  /** Base price in pounds; option values may add to it. */
  price: number;
  /** Original price, only for a genuine reduction. */
  compareAt?: number;
  options?: { name: string; values: [value: string, surcharge?: number][] }[];
  /** Variant titles that are sold out ("22 inch / 180%"), or "*" for the whole product. */
  soldOut?: string[];
  tags?: ProductTag[];
  daysAgo: number;
  description: string;
  details: string[];
  specs: [label: string, value: string][];
  /** Photographs where suitable ones exist, otherwise shot briefs for marked placeholders. */
  images: (Photo | string)[];
};

const toneOf = (department: string): Tone => (department === "jewellery" ? "ivory" : department === "hair" ? "charcoal" : "obsidian");

const SEEDS: Seed[] = [
  // ── Jewellery ──
  {
    handle: "aurelia-layered-chain-necklace", title: "Aurelia Layered Chain Necklace", department: "jewellery", category: "necklaces", price: 68, tags: ["new", "featured"], daysAgo: 2,
    description: "Three fine chains on one clasp, falling at different lengths and finished with a small coin pendant.",
    details: ["Three chains, one clasp", "Adjustable length"],
    specs: [["Finish", "Gold tone"], ["Length", "40 cm, with a 5 cm extender"], ["Fastening", "Lobster clasp"], ["Pendant", "Engraved coin"]],
    images: [{ id: "1635767798638-3e25273a8236" }, { id: "1590548784585-643d2b9f2925" }],
  },
  {
    handle: "celeste-twisted-hoops", title: "Celeste Twisted Hoops", department: "jewellery", category: "earrings", price: 54, tags: ["new", "bestseller"], daysAgo: 4,
    description: "Chunky hoops with a soft twisted texture that catches the light from every side.",
    details: ["Hinged closure", "Medium size"],
    specs: [["Finish", "Gold tone"], ["Diameter", "22 mm"], ["Fastening", "Hinged snap closure"]],
    images: [{ id: "1617038260897-41a1f14a8ca0" }, { id: "1617038220319-276d3cfab638" }],
  },
  {
    handle: "margot-rose-stone-ring", title: "Margot Rose Stone Ring", department: "jewellery", category: "rings", price: 85, tags: ["bestseller"], daysAgo: 30,
    options: [{ name: "Size", values: [["J"], ["L"], ["N"], ["P"]] }], soldOut: ["J"],
    description: "A cushion-cut rose stone in a fine halo, on a slim band.",
    details: ["UK ring sizes J to P"],
    specs: [["Finish", "Rose-gold tone"], ["Stone", "Rose-coloured cushion cut with halo"], ["Band width", "1.8 mm"], ["Sizing", "UK J to P"]],
    images: [{ id: "1603561591411-07134e71a2a9" }],
  },
  {
    handle: "seren-tennis-bracelet", title: "Seren Tennis Bracelet", department: "jewellery", category: "bracelets", price: 95, tags: ["featured", "bestseller"], daysAgo: 21,
    options: [{ name: "Length", values: [["16 cm"], ["18 cm"]] }],
    description: "A continuous line of clear stones with a secure box clasp.",
    details: ["Box clasp with safety catch"],
    specs: [["Finish", "Silver tone"], ["Stones", "Clear, claw set"], ["Fastening", "Box clasp with safety catch"]],
    images: [{ id: "1619119069152-a2b331eb392a" }],
  },
  {
    handle: "odette-teardrop-earrings", title: "Odette Teardrop Earrings", department: "jewellery", category: "earrings", price: 42, tags: ["new"], daysAgo: 5,
    description: "Blush teardrop stones suspended beneath a small round stud.",
    details: ["Stud fastening"],
    specs: [["Finish", "Rose-gold tone"], ["Drop", "32 mm"], ["Fastening", "Butterfly back"]],
    images: [{ id: "1629224316810-9d8805b95e76" }],
  },
  {
    handle: "vienne-stacking-rings", title: "Vienne Stacking Ring Set", department: "jewellery", category: "rings", price: 58, compareAt: 72, tags: ["featured"], daysAgo: 40,
    options: [{ name: "Size", values: [["L"], ["N"], ["P"]] }],
    description: "Three textured bands with a pavé centre, to wear together or apart.",
    details: ["Set of three", "UK ring sizes L to P"],
    specs: [["Finish", "Gold tone"], ["Pieces", "Three bands"], ["Sizing", "UK L to P"]],
    images: [{ id: "1543294001-f7cd5d7fb516" }],
  },
  {
    handle: "isla-pearl-pendant", title: "Isla Pearl Pendant", department: "jewellery", category: "necklaces", price: 48, tags: ["bestseller"], daysAgo: 26,
    description: "A single pearl on a whisper-fine chain, made to sit just below the collarbone.",
    details: ["Lobster clasp"],
    specs: [["Finish", "Gold tone"], ["Length", "42 cm"], ["Pendant", "Single pearl drop"], ["Fastening", "Lobster clasp"]],
    images: [{ id: "1611085583191-a3b181a88401", position: "50% 40%" }],
  },
  {
    handle: "noor-bangle-stack", title: "Noor Bangle Stack", department: "jewellery", category: "bracelets", price: 62, tags: ["new"], daysAgo: 3, soldOut: ["*"],
    description: "A stack of slim textured bangles, worn together for a soft chime.",
    details: ["Set of six"],
    specs: [["Finish", "Gold tone"], ["Pieces", "Six bangles"], ["Inner diameter", "65 mm"]],
    images: [{ id: "1611107683227-e9060eccd846" }],
  },
  {
    handle: "amara-bar-necklace-cuff-set", title: "Amara Bar Necklace & Cuff Set", department: "jewellery", category: "sets", price: 120, tags: ["featured"], daysAgo: 15,
    description: "A slim bar pendant with a matching open cuff, presented together in a gift box.",
    details: ["Gift box included"],
    specs: [["Finish", "Gold tone"], ["Pieces", "Necklace and cuff"], ["Necklace length", "45 cm"], ["Presentation", "Gift box"]],
    images: [{ id: "1569397288884-4d43d6738fbd" }],
  },
  {
    handle: "lumi-sculpted-huggies", title: "Lumi Sculpted Huggies", department: "jewellery", category: "earrings", price: 36, tags: ["bestseller"], daysAgo: 50,
    description: "Small, chunky huggies with a sculpted ridge, for every day.",
    details: ["Hinged closure"],
    specs: [["Finish", "Gold tone"], ["Diameter", "14 mm"], ["Fastening", "Hinged snap closure"]],
    images: [{ id: "1608508644127-ba99d7732fee" }],
  },
  {
    handle: "sola-crescent-pendant", title: "Sola Crescent Pendant", department: "jewellery", category: "necklaces", price: 56, tags: ["new"], daysAgo: 6,
    description: "A stone-set crescent moon on a fine trace chain, made for layering.",
    details: ["Lobster clasp"],
    specs: [["Finish", "Gold tone"], ["Length", "45 cm"], ["Pendant", "Stone-set crescent"], ["Fastening", "Lobster clasp"]],
    images: [{ id: "1599643478518-a784e5dc4c8f" }],
  },
  {
    handle: "rosa-curb-chain-bracelet", title: "Rosa Curb Chain Bracelet", department: "jewellery", category: "bracelets", price: 64, tags: ["bestseller"], daysAgo: 34,
    description: "A bold, polished curb chain that holds its shape on the wrist.",
    details: ["Toggle clasp"],
    specs: [["Finish", "Gold tone"], ["Length", "19 cm"], ["Fastening", "Toggle clasp"]],
    images: [{ id: "1602173574767-37ac01994b2a" }],
  },

  // ── Hair ──
  {
    handle: "body-wave-lace-front-wig", title: "Body Wave Lace Front Wig", department: "hair", category: "wigs", price: 260, tags: ["new", "featured"], daysAgo: 1,
    options: [
      { name: "Length", values: [["18 inch"], ["22 inch", 40], ["26 inch", 80]] },
      { name: "Density", values: [["150%"], ["180%", 30]] },
    ],
    soldOut: ["26 inch / 180%"],
    description: "Soft, loose body-wave texture on a pre-plucked lace front, for a natural hairline.",
    details: ["Lace front", "Lengths 18 to 26 inches"],
    specs: [["Texture", "Body wave"], ["Lace", "13×4 transparent lace front"], ["Cap", "Medium, adjustable straps"], ["Colour", "Natural brown"]],
    images: [{ id: "1523264939339-c89f9dadde2e", position: "50% 30%" }, { id: "1522337360788-8b13dee7a37e" }],
  },
  {
    handle: "straight-hd-lace-wig", title: "Straight HD Lace Wig", department: "hair", category: "wigs", price: 290, tags: ["bestseller"], daysAgo: 18,
    options: [
      { name: "Length", values: [["20 inch"], ["24 inch", 40]] },
      { name: "Density", values: [["150%"], ["180%", 30]] },
    ],
    description: "Silky straight hair on a fine HD lace that melts into the skin.",
    details: ["HD lace", "Lengths 20 and 24 inches"],
    specs: [["Texture", "Silky straight"], ["Lace", "13×4 HD lace frontal"], ["Cap", "Medium, adjustable straps"], ["Colour", "Natural brown"]],
    images: [{ id: "1544005313-94ddf0286df2", position: "50% 30%" }],
  },
  {
    handle: "straight-fringe-wig", title: "Straight Fringe Wig", department: "hair", category: "wigs", price: 185, tags: ["new"], daysAgo: 6,
    options: [{ name: "Length", values: [["14 inch"], ["18 inch", 30]] }],
    description: "A full, face-framing fringe with a smooth straight fall. Glueless, so it goes on in minutes.",
    details: ["Glueless fit"],
    specs: [["Texture", "Straight with full fringe"], ["Lace", "Glueless, no lace front"], ["Density", "150%"], ["Colour", "Auburn"]],
    images: [{ id: "1616683693504-3ea7e9ad6fec", position: "50% 30%" }],
  },
  {
    handle: "deep-wave-bundles", title: "Deep Wave Bundles", department: "hair", category: "bundles", price: 85, tags: ["bestseller", "featured"], daysAgo: 22,
    options: [{ name: "Length", values: [["16 inch"], ["20 inch", 20], ["24 inch", 40]] }],
    description: "Defined deep-wave curls with natural bounce and movement.",
    details: ["Sold per bundle", "Lengths 16 to 24 inches"],
    specs: [["Texture", "Deep wave"], ["Sold as", "Single bundle"], ["Colour", "Natural black"]],
    images: [{ id: "1611601322175-ef8ec8c85f01", position: "50% 25%" }],
  },
  {
    handle: "silky-straight-bundles", title: "Silky Straight Bundles", department: "hair", category: "bundles", price: 78, tags: ["new"], daysAgo: 7,
    options: [{ name: "Length", values: [["16 inch"], ["20 inch", 20]] }],
    description: "Smooth, silky straight bundles in a soft honey blonde.",
    details: ["Sold per bundle"],
    specs: [["Texture", "Silky straight"], ["Sold as", "Single bundle"], ["Colour", "Honey blonde"]],
    images: [{ id: "1604072366595-e75dc92d6bdc", position: "50% 30%" }],
  },
  {
    handle: "kinky-curly-closure", title: "Kinky Curly Lace Closure", department: "hair", category: "closures", price: 95, daysAgo: 35,
    options: [{ name: "Lace size", values: [["4×4"], ["5×5", 20]] }],
    description: "A lace closure in a full kinky curly texture, for a seamless natural part.",
    details: ["Free part"],
    specs: [["Texture", "Kinky curly"], ["Lace", "Transparent lace, free part"], ["Colour", "Natural black"]],
    images: [{ id: "1519699047748-de8e457a634e" }],
  },
  {
    handle: "copper-body-wave-frontal", title: "Copper Body Wave Frontal", department: "hair", category: "frontals", price: 135, tags: ["featured"], daysAgo: 28,
    description: "An ear-to-ear body-wave frontal in a warm copper tone.",
    details: ["13×4 lace"],
    specs: [["Texture", "Body wave"], ["Lace", "13×4 transparent lace"], ["Colour", "Copper"]],
    images: [{ id: "1526510747491-58f928ec870f", position: "50% 35%" }],
  },
  {
    handle: "hair-care-set", title: "Hair Care Set", department: "hair", category: "other", price: 38, daysAgo: 45,
    description: "A brush, towel and care bar, presented together for an at-home routine.",
    details: ["Three pieces"],
    specs: [["Includes", "Brush, towel, care bar"], ["Suitable for", "Wigs, bundles and natural hair"]],
    images: [{ id: "1590439471364-192aa70c0b53" }],
  },

  // ── Wristwatches ──
  {
    handle: "roma-rose-gold-watch", title: "Roma Rose Gold Watch", department: "wristwatches", category: "womens", price: 145, tags: ["bestseller", "featured"], daysAgo: 24,
    options: [{ name: "Strap", values: [["Taupe leather"], ["Black leather"]] }],
    description: "A clean white dial with fine rose indices, in a slim rose-gold-tone case.",
    details: ["Leather strap", "Slim case"],
    specs: [["Movement", "Quartz"], ["Case", "36 mm, rose-gold-tone stainless steel"], ["Dial", "White, baton indices"], ["Strap", "Leather, pin buckle"]],
    images: [{ id: "1524592094714-0f0654e20314", position: "58% 50%" }],
  },
  {
    handle: "elara-gold-mesh-watch", title: "Elara Gold Mesh Watch", department: "wristwatches", category: "womens", price: 165, tags: ["new", "featured"], daysAgo: 9,
    description: "A slim round case on a fine gold mesh bracelet.",
    details: ["Mesh bracelet", "Slim case"],
    specs: [["Movement", "Quartz"], ["Case", "32 mm, gold-tone stainless steel"], ["Bracelet", "Mesh, slide clasp"]],
    images: ["Packshot: gold mesh watch, dial facing camera, black background, no visible branding", "On-wrist: watch with a black sleeve, low-key light"],
  },
  {
    handle: "atlas-chronograph", title: "Atlas Chronograph", department: "wristwatches", category: "mens", price: 240, tags: ["bestseller"], daysAgo: 12,
    description: "A three-register chronograph on a steel bracelet.",
    details: ["Steel bracelet", "Chronograph"],
    specs: [["Movement", "Quartz chronograph"], ["Case", "42 mm, stainless steel"], ["Bracelet", "Steel link, fold-over clasp"]],
    images: ["Packshot: steel chronograph at a slight angle, black background, no visible branding", "On-wrist: chronograph with a shirt cuff"],
  },
  {
    handle: "kensington-leather-watch", title: "Kensington Leather Watch", department: "wristwatches", category: "mens", price: 175, compareAt: 210, daysAgo: 38,
    description: "A clean white dial on a dark brown leather strap.",
    details: ["Leather strap"],
    specs: [["Movement", "Quartz"], ["Case", "40 mm, stainless steel"], ["Strap", "Brown leather, pin buckle"]],
    images: ["Packshot: white-dial watch on brown leather, black background, no visible branding"],
  },
  {
    handle: "meridian-steel-watch", title: "Meridian Steel Watch", department: "wristwatches", category: "other", price: 155, tags: ["new"], daysAgo: 11,
    description: "An everyday unisex steel watch.",
    details: ["Steel bracelet"],
    specs: [["Movement", "Quartz"], ["Case", "38 mm, stainless steel"], ["Bracelet", "Steel link"]],
    images: ["Packshot: unisex steel watch lying flat on black leather, no visible branding"],
  },
  {
    handle: "noir-minimal-watch", title: "Noir Minimal Watch", department: "wristwatches", category: "other", price: 130, tags: ["bestseller"], daysAgo: 33, soldOut: ["*"],
    description: "An all-black case and dial with no numerals.",
    details: ["Black case"],
    specs: [["Movement", "Quartz"], ["Case", "40 mm, black-coated steel"], ["Strap", "Black leather"]],
    images: ["Packshot: all-black minimal watch on black, rim-lit, no visible branding"],
  },
];

const NOW = Date.UTC(2026, 10, 1);

/** Every combination of option values, in order: [["18 inch", "150%"], ["18 inch", "180%"], …]. */
function combinations(options: NonNullable<Seed["options"]>): [string, number][][] {
  return options.reduce<[string, number][][]>(
    (acc, o) => acc.flatMap((combo) => o.values.map(([value, surcharge]) => [...combo, [value, surcharge ?? 0] as [string, number]])),
    [[]],
  );
}

export const PRODUCTS: Product[] = SEEDS.map((s) => {
  const tone = toneOf(s.department);
  const options: ProductOption[] = (s.options ?? []).map((o) => ({ name: o.name, values: o.values.map(([v]) => v) }));
  const combos = s.options?.length ? combinations(s.options) : [[]];
  const variants: Variant[] = combos.map((combo, i) => {
    const title = combo.map(([v]) => v).join(" / ") || "Default";
    const surcharge = combo.reduce((sum, [, n]) => sum + n, 0);
    return {
      id: `var_${s.handle}_${i}`,
      title,
      options: Object.fromEntries(combo.map(([v], j) => [options[j].name, v])),
      sku: `SAMPLE-${s.handle.toUpperCase().slice(0, 12)}-${i + 1}`,
      price: gbp(s.price + surcharge),
      compareAtPrice: s.compareAt ? gbp(s.compareAt + surcharge) : undefined,
      inStock: !(s.soldOut?.includes("*") || s.soldOut?.includes(title)),
    };
  });
  const images = s.images.map((im, i) => {
    const alt = i === 0 ? s.title : `${s.title}, view ${i + 1}`;
    return typeof im === "string" ? slot(im, tone, alt) : stock(im.id, alt, 1600, 2000, im.position);
  });
  return {
    id: `prod_${s.handle}`,
    handle: s.handle,
    title: s.title,
    description: s.description,
    details: s.details,
    department: s.department,
    category: s.category,
    images,
    options,
    variants,
    specs: s.specs.map(([label, value]) => ({ label, value })),
    badge: s.compareAt ? "Sale" : s.tags?.includes("new") ? "New" : undefined,
    tags: s.tags ?? [],
    createdAt: new Date(NOW - s.daysAgo * 86400000).toISOString(),
    isPlaceholder: true,
  };
});
