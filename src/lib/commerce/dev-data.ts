/**
 * DEVELOPMENT DATA — NOT REAL PRODUCTS.
 *
 * A sample catalogue so the storefront can be designed and tested before the commerce backend
 * is connected. Every product has `isPlaceholder: true`, names and prices are illustrative, and
 * no photograph is attached: each image slot carries a shot brief and renders as a clearly
 * marked temporary placeholder. Replace all of this with real data from the commerce backend.
 */
import type { Category, Department, ImageAsset, Product, ProductTag, Tone, Variant } from "./types";

const img = (brief: string, tone: Tone, alt: string, width = 1600, height = 2000): ImageAsset => ({ brief, tone, alt, width, height });
const gbp = (amount: number) => ({ amount, currency: "GBP" as const });

const cat = (department: string, tone: Tone, handle: string, name: string, description: string, brief: string): Category => ({
  id: `cat_${department}_${handle}`,
  handle,
  name,
  department,
  description,
  image: img(brief, tone, name, 1200, 1500),
});

export const DEPARTMENTS: Department[] = [
  {
    id: "dept_jewellery",
    handle: "jewellery",
    name: "Jewellery",
    tagline: "Pieces that finish the look",
    description: "Necklaces, earrings, rings and bracelets chosen to be layered, gifted and worn every day.",
    image: img("Campaign: model in an ivory knit wearing layered gold necklaces and hoops, warm window light, close crop at the collarbone", "sand", "Model wearing layered gold necklaces"),
    categories: [
      cat("jewellery", "sand", "necklaces", "Necklaces", "Chains, pendants and layering pieces.", "Necklaces on a neckline, gold chains layered at three lengths, soft daylight"),
      cat("jewellery", "sand", "earrings", "Earrings", "Hoops, studs and drops.", "Profile crop: gold hoop earring, hair tucked behind the ear, warm light"),
      cat("jewellery", "sand", "rings", "Rings", "Signets, stacks and statement rings.", "Hand resting on ivory linen wearing a stack of three gold rings"),
      cat("jewellery", "sand", "bracelets", "Bracelets", "Chains, cuffs and tennis bracelets.", "Wrist detail: gold chain bracelet and cuff on a bare wrist, side light"),
      cat("jewellery", "sand", "sets", "Jewellery sets", "Matched pieces, ready to gift.", "Flat lay: necklace and earring set in an open black gift box on ivory card"),
    ],
  },
  {
    id: "dept_hair",
    handle: "hair",
    name: "Hair",
    tagline: "Effortless, natural finish",
    description: "Wigs, bundles, closures and frontals in natural textures and lengths.",
    image: img("Campaign: model with long body-wave hair, turned three-quarters away, charcoal backdrop, hair catching rim light", "charcoal", "Model with long body-wave hair"),
    categories: [
      cat("hair", "charcoal", "wigs", "Wigs", "Lace front and HD lace wigs.", "Model wearing a straight HD lace wig, shoulder crop, charcoal backdrop"),
      cat("hair", "charcoal", "bundles", "Hair bundles", "Bundles in natural textures.", "Three hair bundles fanned out on dark velvet, showing texture"),
      cat("hair", "charcoal", "closures", "Closures", "Lace closures for a seamless part.", "Close-up of a lace closure parting on a mannequin, soft light"),
      cat("hair", "charcoal", "frontals", "Frontals", "Ear-to-ear lace frontals.", "Frontal hairline detail on a model, natural edges, side light"),
      cat("hair", "charcoal", "other", "Care & accessories", "Care products and accessories.", "Silk scarf, wide-tooth comb and care bottles arranged on charcoal stone"),
    ],
  },
  {
    id: "dept_wristwatches",
    handle: "wristwatches",
    name: "Wristwatches",
    tagline: "Time, worn well",
    description: "Watches for women and men, from slim dress watches to everyday steel.",
    image: img("Campaign: wrist in a black tailored sleeve wearing a gold mesh watch, obsidian background, single hard light", "obsidian", "Wrist wearing a gold mesh watch"),
    categories: [
      cat("wristwatches", "obsidian", "womens", "Women's watches", "Slim cases and refined bracelets.", "Women's gold watch on a wrist, sleeve pushed back, dark background"),
      cat("wristwatches", "obsidian", "mens", "Men's watches", "Chronographs, steel and leather.", "Men's chronograph on a leather strap, shirt cuff, low-key light"),
      cat("wristwatches", "obsidian", "other", "Other watches", "Unisex and further collections.", "Three watches laid side by side on black leather, overhead"),
    ],
  },
];

type Seed = {
  handle: string;
  title: string;
  department: string;
  category: string;
  price: number;
  compareAt?: number;
  options?: [string, number?][]; // [variant title, price override]
  badge?: string;
  tags?: ProductTag[];
  daysAgo: number;
  description: string;
  details: string[];
  briefs: string[];
};

const toneOf = (department: string): Tone => (department === "jewellery" ? "ivory" : department === "hair" ? "charcoal" : "obsidian");

const SEEDS: Seed[] = [
  // Jewellery
  { handle: "aurelia-layered-chain-necklace", title: "Aurelia Layered Chain Necklace", department: "jewellery", category: "necklaces", price: 68, options: [["Gold"], ["Silver"]], badge: "New", tags: ["new", "featured"], daysAgo: 2, description: "Two fine chains on one clasp, set to fall at different lengths.", details: ["Two chains, one clasp", "Adjustable length"], briefs: ["Packshot: layered gold chain necklace laid in a soft curve on ivory card", "On-model: necklace worn with an open white shirt, collarbone crop"] },
  { handle: "celeste-pave-hoops", title: "Celeste Pavé Hoops", department: "jewellery", category: "earrings", price: 54, badge: "New", tags: ["new", "bestseller"], daysAgo: 4, description: "Medium hoops lined with small sparkling stones.", details: ["Hinged closure", "Medium size"], briefs: ["Packshot: pair of pavé hoops standing on ivory, one slightly behind the other", "On-model: hoop worn with hair tucked back, profile crop"] },
  { handle: "margot-signet-ring", title: "Margot Signet Ring", department: "jewellery", category: "rings", price: 45, options: [["J"], ["L"], ["N"], ["P"]], tags: ["bestseller"], daysAgo: 30, description: "A smooth oval signet with a softly domed face.", details: ["UK ring sizes J to P", "Polished finish"], briefs: ["Packshot: gold signet ring at a three-quarter angle on ivory, soft shadow"] },
  { handle: "seren-tennis-bracelet", title: "Seren Tennis Bracelet", department: "jewellery", category: "bracelets", price: 95, tags: ["featured", "bestseller"], daysAgo: 21, description: "A continuous line of stones with a secure box clasp.", details: ["Box clasp with safety catch"], briefs: ["Packshot: tennis bracelet in a loose S-curve on ivory", "On-model: bracelet on a wrist resting on linen"] },
  { handle: "odette-pearl-drop-earrings", title: "Odette Pearl Drop Earrings", department: "jewellery", category: "earrings", price: 42, badge: "New", tags: ["new"], daysAgo: 5, description: "A single pearl drop beneath a small gold stud.", details: ["Stud fastening"], briefs: ["Packshot: pearl drop earrings hanging from a fine display bar, ivory background"] },
  { handle: "vienne-stacking-rings", title: "Vienne Stacking Ring Set", department: "jewellery", category: "rings", price: 58, compareAt: 72, options: [["L"], ["N"], ["P"]], badge: "Sale", tags: ["featured"], daysAgo: 40, description: "Three slim bands to wear together or apart.", details: ["Set of three", "UK ring sizes L to P"], briefs: ["Packshot: three stacked gold bands on an ivory stone"] },
  { handle: "isla-herringbone-necklace", title: "Isla Herringbone Necklace", department: "jewellery", category: "necklaces", price: 74, tags: ["bestseller"], daysAgo: 26, description: "A flat, liquid-looking herringbone chain.", details: ["Lobster clasp"], briefs: ["Packshot: herringbone chain coiled on ivory card, catching light"] },
  { handle: "noor-cuff-bracelet", title: "Noor Cuff Bracelet", department: "jewellery", category: "bracelets", price: 62, badge: "New", tags: ["new"], daysAgo: 3, description: "An open cuff with a gentle sculpted curve.", details: ["Slightly adjustable"], briefs: ["Packshot: sculpted gold cuff standing on its edge, ivory background"] },
  { handle: "amara-necklace-earring-set", title: "Amara Necklace & Earring Set", department: "jewellery", category: "sets", price: 120, tags: ["featured"], daysAgo: 15, description: "A pendant necklace with matching drop earrings, presented together.", details: ["Gift box included"], briefs: ["Flat lay: pendant necklace and matching earrings in an open black gift box"] },
  { handle: "lumi-huggie-earrings", title: "Lumi Huggie Earrings", department: "jewellery", category: "earrings", price: 36, tags: ["bestseller"], daysAgo: 50, description: "Small, chunky huggies for every day.", details: ["Hinged closure"], briefs: ["Packshot: pair of chunky gold huggies side by side on ivory"] },

  // Hair
  { handle: "body-wave-lace-front-wig", title: "Body Wave Lace Front Wig", department: "hair", category: "wigs", price: 260, options: [["18 inch"], ["22 inch", 300], ["26 inch", 340]], badge: "New", tags: ["new", "featured"], daysAgo: 1, description: "Soft body-wave texture with a pre-plucked lace front.", details: ["Lace front", "Lengths 18 to 26 inches"], briefs: ["On-model: body-wave wig, three-quarter view, charcoal backdrop", "Detail: lace front hairline close-up"] },
  { handle: "straight-hd-lace-wig", title: "Straight HD Lace Wig", department: "hair", category: "wigs", price: 290, options: [["20 inch"], ["24 inch", 330]], tags: ["bestseller"], daysAgo: 18, description: "Silky straight hair on a transparent HD lace.", details: ["HD lace", "Lengths 20 and 24 inches"], briefs: ["On-model: straight HD lace wig, front view, charcoal backdrop"] },
  { handle: "bone-straight-bob-wig", title: "Bone Straight Bob Wig", department: "hair", category: "wigs", price: 185, badge: "New", tags: ["new"], daysAgo: 6, description: "A blunt, jaw-length bob with a sleek finish.", details: ["Glueless fit"], briefs: ["On-model: sleek bob wig, profile, charcoal backdrop"] },
  { handle: "deep-wave-bundles", title: "Deep Wave Bundles", department: "hair", category: "bundles", price: 85, options: [["16 inch"], ["20 inch", 105], ["24 inch", 125]], tags: ["bestseller", "featured"], daysAgo: 22, description: "Defined deep-wave texture with natural bounce.", details: ["Sold per bundle", "Lengths 16 to 24 inches"], briefs: ["Product: deep-wave bundles fanned out on dark velvet"] },
  { handle: "silky-straight-bundles", title: "Silky Straight Bundles", department: "hair", category: "bundles", price: 78, options: [["16 inch"], ["20 inch", 98]], tags: ["new"], badge: "New", daysAgo: 7, description: "Smooth, silky straight bundles.", details: ["Sold per bundle"], briefs: ["Product: straight bundles laid flat in a fan on charcoal"] },
  { handle: "kinky-curly-closure", title: "Kinky Curly Lace Closure", department: "hair", category: "closures", price: 95, tags: [], daysAgo: 35, description: "A 4×4 lace closure in a kinky curly texture.", details: ["4×4 lace"], briefs: ["Detail: kinky curly closure on a mannequin head, soft light"] },
  { handle: "body-wave-frontal", title: "Body Wave 13×4 Frontal", department: "hair", category: "frontals", price: 135, tags: ["featured"], daysAgo: 28, description: "Ear-to-ear body-wave frontal on transparent lace.", details: ["13×4 lace"], briefs: ["Detail: frontal hairline on a model, side light"] },
  { handle: "silk-scarf-care-set", title: "Silk Scarf & Care Set", department: "hair", category: "other", price: 38, tags: [], daysAgo: 45, description: "A silk scarf with a wide-tooth comb and edge brush.", details: ["Three pieces"], briefs: ["Flat lay: silk scarf, comb and brush arranged on charcoal stone"] },

  // Wristwatches
  { handle: "elara-gold-mesh-watch", title: "Elara Gold Mesh Watch", department: "wristwatches", category: "womens", price: 165, badge: "New", tags: ["new", "featured"], daysAgo: 2, description: "A slim round case on a fine gold mesh bracelet.", details: ["Mesh bracelet", "Slim case"], briefs: ["Packshot: gold mesh watch, dial facing camera, black background", "On-wrist: watch with a black sleeve, low-key light"] },
  { handle: "roma-rose-dial-watch", title: "Roma Rose Dial Watch", department: "wristwatches", category: "womens", price: 145, tags: ["bestseller"], daysAgo: 24, description: "A soft rose dial on a slim leather strap.", details: ["Leather strap"], briefs: ["Packshot: rose-dial watch on its leather strap, black background"] },
  { handle: "atlas-chronograph", title: "Atlas Chronograph", department: "wristwatches", category: "mens", price: 240, tags: ["featured", "bestseller"], daysAgo: 12, description: "A three-register chronograph on a steel bracelet.", details: ["Steel bracelet", "Chronograph"], briefs: ["Packshot: steel chronograph at a slight angle, black background", "On-wrist: chronograph with a shirt cuff"] },
  { handle: "kensington-leather-watch", title: "Kensington Leather Watch", department: "wristwatches", category: "mens", price: 175, compareAt: 210, badge: "Sale", tags: [], daysAgo: 38, description: "A clean white dial on a dark brown leather strap.", details: ["Leather strap"], briefs: ["Packshot: white-dial watch on brown leather, black background"] },
  { handle: "meridian-steel-watch", title: "Meridian Steel Watch", department: "wristwatches", category: "other", price: 155, badge: "New", tags: ["new"], daysAgo: 8, description: "An everyday unisex steel watch.", details: ["Steel bracelet"], briefs: ["Packshot: unisex steel watch lying flat on black leather"] },
  { handle: "noir-minimal-watch", title: "Noir Minimal Watch", department: "wristwatches", category: "other", price: 130, tags: ["bestseller"], daysAgo: 33, description: "An all-black case and dial with no numerals.", details: ["Black case"], briefs: ["Packshot: all-black minimal watch on black, rim-lit"] },
];

const NOW = Date.UTC(2026, 10, 1);

export const PRODUCTS: Product[] = SEEDS.map((s) => {
  const tone = toneOf(s.department);
  const variants: Variant[] = (s.options ?? [["Default"]]).map(([title, override], i) => ({
    id: `var_${s.handle}_${i}`,
    title,
    sku: `SAMPLE-${s.handle.toUpperCase().slice(0, 12)}-${i + 1}`,
    price: gbp(override ?? s.price),
    compareAtPrice: s.compareAt ? gbp(s.compareAt) : undefined,
    inStock: true,
  }));
  return {
    id: `prod_${s.handle}`,
    handle: s.handle,
    title: s.title,
    description: s.description,
    details: s.details,
    department: s.department,
    category: s.category,
    images: s.briefs.map((b, i) => img(b, tone, i === 0 ? s.title : `${s.title}, view ${i + 1}`)),
    variants,
    badge: s.badge,
    tags: s.tags ?? [],
    createdAt: new Date(NOW - s.daysAgo * 86400000).toISOString(),
    isPlaceholder: true,
  };
});
