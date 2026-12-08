/**
 * Editable site content: announcement, homepage copy, campaign imagery and footer settings.
 * Kept out of components so it can later come from a CMS or the commerce backend.
 *
 * Imagery with a `src` is TEMPORARY stock photography (see TEMP-PHOTOGRAPHY.md) until the brand's
 * own campaign photography is supplied. Contact details, social handles and payment methods stay
 * blank until the brand confirms them; components hide whatever is blank.
 */
import type { ImageAsset } from "@/lib/commerce/types";
import { stock } from "@/lib/temp-photo";

export type Announcement = { text: string; href?: string };

export const site = {
  name: "POSH JEWELS",

  /**
   * Brand mark: the RS monogram from the brand card (public/brand/logo-mark.png, cut from the card
   * supplied by the client). Replace with a vector original (SVG) when available, keeping the size ratio.
   */
  logo: { mark: "/brand/logo-mark.png", width: 169, height: 186 },
  /** Brand tagline from the brand guide. */
  tagline: "Your Beauty, Our Pride",

  /** Rotating messages in the announcement bar: practical shopping information only, no unconfirmed promises. */
  announcement: [
    { text: "Quality & durability: the Posh Jewels promise", href: "/about#promise" },
    { text: "New in: jewellery, watches and accessories", href: "/new-arrivals" },
    { text: "Every customer is family. Discover our story", href: "/about" },
  ] as Announcement[],

  /**
   * The store currently sells in one region. More regions and currencies appear in the header
   * selector once the commerce backend supports them.
   */
  region: { country: "United Kingdom", currency: "GBP", symbol: "£" },

  /** Hero: the brand card's tagline, the brand document's watchword. */
  hero: {
    eyebrow: "Your Beauty, Our Pride",
    headline: ["Elegance,", "made to *last.*"],
    subline: "Quality & Durability, always",
    copy: "Exquisite jewellery, wristwatches and accessories, carefully selected for quality and chosen to be worn, loved and relied on, day after day.",
    primary: { label: "Shop the collection", href: "/shop" },
    secondary: { label: "Explore new in", short: "New in", href: "/new-arrivals" },
    /** The three brand pillars, set as a strip beneath the hero. */
    strapline: ["Quality", "Durability", "Love"],
    image: stock("1633810542706-90e5ff7557be", "Model in black wearing a gold chain necklace and bracelet", 1600, 2000, "50% 30%"),
    mobileImage: stock("1633810542706-90e5ff7557be", "Model in black wearing a gold chain necklace and bracelet", 1200, 1500, "50% 20%"),
  },

  /** Editorial collection banners. */
  edits: {
    jewel: {
      eyebrow: "Jewellery",
      title: "The Jewel *Edit*",
      copy: "Everyday pieces. Standout details. Jewellery that brings your look together.",
      cta: { label: "Discover jewellery", href: "/shop/jewellery" },
      image: stock("1600721391689-2564bb8055de", "Layered gold necklaces and fine rings with a white blouse", 1400, 1750, "50% 40%"),
      detail: stock("1617038220319-276d3cfab638", "Close-up of twisted gold hoops on a stone", 800, 1000),
      detailLink: { label: "Earrings", href: "/shop/jewellery/earrings" },
    },
    hair: {
      eyebrow: "Hair",
      title: "The Hair *Edit*",
      copy: "Find your texture, your length and your next signature look.",
      cta: { label: "Explore hair", href: "/shop/hair" },
      image: stock("1616683693504-3ea7e9ad6fec", "Model with a glossy auburn fringe", 1400, 1750, "50% 30%"),
      detail: stock("1522337360788-8b13dee7a37e", "Long wavy hair seen from behind", 900, 1125),
      /** Texture shortcuts: search matches products by their texture specification. */
      textures: [
        { label: "Body wave", href: "/search?q=body%20wave" },
        { label: "Deep wave", href: "/search?q=deep%20wave" },
        { label: "Curly", href: "/search?q=curly" },
        { label: "Straight", href: "/search?q=straight" },
      ],
    },
  },

  /**
   * BRAND IDENTITY, from the client's own brand document (handwritten notes, supplied Dec 2026).
   * Everything here restates what the business says about itself: its age ("almost a decade"),
   * what it sells, its watchword (quality & durability), its customer philosophy and its vision.
   * No awards, certifications, customer numbers or guarantees: add them only once confirmed.
   * The three pillars are Quality, Durability and Love.
   */
  brand: {
    watchword: "Quality & Durability",
    pillars: [
      { title: "Quality", text: "Every piece is carefully selected to a high standard, from the materials to the finish, before it earns a place in our collection." },
      { title: "Durability", text: "Accessories made from quality materials, chosen to be worn and relied on, and enjoyed long beyond the moment." },
      { title: "Love", text: "Every customer is family. Every purchase carries a share of our love." },
    ],
    promise: {
      eyebrow: "The Posh Jewels promise",
      title: "Quality & *Durability*",
      intro: "Two words have guided us from the very beginning, and they guide every piece we choose for you today.",
      cta: { label: "Read our story", href: "/about" },
    },
    /** Why choose us: the brand's values, in the customer's terms. */
    values: [
      { title: "Quality, carefully chosen", text: "We hold every piece to a high standard before it reaches our collection, so what you receive is something we're proud of." },
      { title: "Made to last", text: "We favour accessories you can enjoy and rely on over time, not pieces that fade after one occasion." },
      { title: "Your everyday style", text: "From simple sets to statement watches, we exist to meet your daily fashion and accessory needs." },
      { title: "We listen, and improve", text: "We never dismiss a complaint or criticism. Your feedback has made us better, and it always will." },
    ],
    family: {
      eyebrow: "Our customer philosophy",
      headline: "One big *family.*",
      body: "To us, you're never just a customer. You're part of us. When you shop with Posh Jewels and wear our accessories, you carry a share of our love with you.",
      note: "And like family, we listen. Every comment, compliment and criticism helps us become the best we can be.",
      cta: { label: "Shop the collection", href: "/shop" },
      secondary: { label: "Our story", href: "/about" },
      image: stock("1620122303020-87ec826cf70d", "Black and white portrait with a sleek hairline", 1400, 1750, "50% 30%"),
      detail: stock("1631965004544-1762fc696476", "Gold pendants resting in an open palm", 900, 1125),
    },
    vision: {
      eyebrow: "Our vision",
      headline: "A *household* name.",
      body: "We'll keep improving what we do, maintaining our quality and building our brand, with one ambition in mind: to see Posh Jewels become a household name in fashion and accessories.",
    },
  },

  /** About page ("Our story"): the client's account of the business, refined. */
  about: {
    eyebrow: "Our story",
    headline: "Built on *quality,* for almost a decade.",
    intro: "Posh Jewels is an online fashion and accessories store, created to serve everyone who loves fashion and glamour.",
    story: [
      "For almost a decade, we've been bringing exquisite jewellery, wristwatches and accessories to our customers: bangles, earrings, necklaces, anklets, wristbands, simple jewellery sets and watches, each one carefully selected and made from quality materials.",
      "From the start, two words have been our watchword: quality and durability. They have kept us going in a fast-moving fashion industry, and they shape every decision we make, from the pieces we choose to the way we look after you.",
      "Your satisfaction, and your everyday needs, are our first priority. We're still growing, still learning, and still raising the standard, one beautiful piece at a time.",
    ],
    quote: "Quality and durability have been our watchword from the very beginning.",
    image: stock("1590548784585-643d2b9f2925", "Fine gold necklaces layered over an olive top", 1400, 1750),
    detail: stock("1631965004544-1762fc696476", "Gold pendants resting in an open palm", 900, 1200),
  },

  /**
   * FAQ answers state only what is true today. REPLACE each answer with the confirmed policy
   * (delivery destinations and times, returns, contact details) as soon as POSH JEWELS supplies it.
   */
  faq: [
    {
      q: "What makes Posh Jewels different?",
      a: "Quality and durability. For almost a decade they've been our watchword: every piece is carefully selected and made from quality materials, so you can enjoy it and rely on it long after you first wear it. And we treat every customer as family.",
      link: { label: "Our story", href: "/about" },
    },
    {
      q: "How do I place an order?",
      a: "Add pieces to your bag and check out: enter your delivery details, choose a delivery option, apply any discount code and pay securely through Flutterwave (card, bank transfer and more). You'll get an order confirmation by email, and a link to follow your order.",
      link: { label: "Shop the collection", href: "/shop" },
    },
    {
      q: "Where do you deliver?",
      a: "POSH JEWELS is based in the United Kingdom and serves customers in the UK, Nigeria and internationally. Delivery destinations, options and costs will be confirmed on our Delivery page before checkout opens.",
      link: { label: "Delivery information", href: "/delivery" },
    },
    {
      q: "How long does delivery take?",
      a: "Delivery times will be published on our Delivery page when checkout opens. We'd rather confirm them than guess.",
      link: { label: "Delivery information", href: "/delivery" },
    },
    {
      q: "Can I return or exchange an item?",
      a: "Our returns and exchange policy will be published before checkout opens, including any items that can't be returned for hygiene reasons. It won't affect your statutory rights.",
      link: { label: "Returns & refunds", href: "/returns" },
    },
    {
      q: "How can I contact customer support?",
      a: "Visit our Contact page. Our email and phone details will be listed there, and in the footer, as soon as they're confirmed. We welcome every comment, including complaints and criticism: they help us improve.",
      link: { label: "Contact us", href: "/contact" },
    },
  ] as { q: string; a: string; link?: { label: string; href: string } }[],

  instagram: {
    handle: "", // e.g. "poshjewel": leave blank until confirmed; the gallery then links to the account
    tiles: [
      stock("1600721391689-2564bb8055de", "Layered necklaces and fine rings with a white blouse", 1000, 1250),
      stock("1531746020798-e6953c6e8e04", "Sleek bun with a fine gold chain", 900, 900),
      stock("1611432579699-484f7990b127", "Smiling portrait with short natural hair and gold hoops", 900, 900, "50% 30%"),
      stock("1569388330292-79cc1ec67270", "Hoop earrings and sunglasses laid out on white", 900, 900),
      stock("1581044777550-4cfa60707c03", "Model in a pink ruffled dress with drop earrings", 1000, 1250, "50% 30%"),
      stock("1623321673989-830eff0fd59f", "Gold heart locket held in a hand", 900, 900),
    ] as ImageAsset[],
  },

  newsletter: {
    headline: "First to know.",
    copy: "New arrivals, restocks and the occasional edit. No noise.",
  },

  footer: {
    blurb: "Exquisite jewellery, wristwatches and accessories, chosen for quality and durability. Every customer is family.",
    contact: { email: "", phone: "" }, // supplied by the brand
    /** Social profile URLs. Only those filled in are shown. */
    social: { instagram: "", tiktok: "", facebook: "" },
    /**
     * Payment methods shown in the footer. Leave empty until checkout is live and each method is
     * verified with the payment provider; never list a method the store cannot accept.
     */
    payments: [] as string[],
  },
};
