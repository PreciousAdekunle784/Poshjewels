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

  /** Rotating messages in the announcement bar. Keep each short; links are optional. */
  /** Rotating messages in the announcement bar: practical shopping information only, no unconfirmed promises. */
  announcement: [
    { text: "Checkout opens soon. Save your favourites", href: "/wishlist" },
    { text: "New in: jewellery, hair and wristwatches", href: "/new-arrivals" },
    { text: "Delivery and returns information", href: "/delivery" },
  ] as Announcement[],

  /**
   * The store currently sells in one region. More regions and currencies appear in the header
   * selector once the commerce backend supports them.
   */
  region: { country: "United Kingdom", currency: "GBP", symbol: "£" },

  /** Hero copy is the brand guide's own wording. */
  hero: {
    eyebrow: "Your Beauty, Our Pride",
    headline: ["Elegance.", "Beauty.", "*Luxury.*"],
    subline: "Discover your sparkle",
    copy: "The finishing touches that make every look unforgettable. Explore jewellery, hair and accessories selected for your individual style.",
    primary: { label: "Shop the collection", href: "/shop" },
    secondary: { label: "Explore new in", short: "New in", href: "/new-arrivals" },
    /** The brand guide's closing line, set as a strip beneath the hero. */
    strapline: ["Timeless beauty", "Exceptional style"],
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

  /** Brand editorial. Deliberately limited to what the brand does; no invented history or claims. */
  story: {
    eyebrow: "Posh Jewels",
    headline: "It's all in the *details.*",
    body: "From the pieces you wear every day to the ones that make an entrance, find something that feels like you.",
    cta: { label: "Shop collection", href: "/shop" },
    secondary: { label: "About Posh Jewels", href: "/about" },
    image: stock("1620122303020-87ec826cf70d", "Black and white portrait with a sleek hairline", 1400, 1750, "50% 30%"),
    detail: stock("1631965004544-1762fc696476", "Gold pendants resting in an open palm", 900, 1125),
  },

  /** About page. Describes the approach only: no founding story or claims until the brand supplies them. */
  about: {
    eyebrow: "About Posh Jewels",
    headline: "Chosen to be *worn,* not kept for best.",
    body: "Every piece is selected for how it looks on, how it feels through the day and how it sits with everything else you wear. Jewellery, hair and watches, considered together.",
    image: stock("1590548784585-643d2b9f2925", "Fine gold necklaces layered over an olive top", 1400, 1750),
    detail: stock("1631965004544-1762fc696476", "Gold pendants resting in an open palm", 900, 1200),
  },

  /**
   * FAQ answers state only what is true today. REPLACE each answer with the confirmed policy
   * (delivery destinations and times, returns, contact details) as soon as POSH JEWELS supplies it.
   */
  faq: [
    {
      q: "How do I place an order?",
      a: "Online checkout is opening soon. Until then, browse the collection and add pieces to your bag or wishlist: both are saved on this device, ready for when checkout opens.",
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
      a: "Visit our Contact page. Our email and phone details will be listed there, and in the footer, as soon as they're confirmed.",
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
    blurb: "Jewellery, hair and wristwatches. Elegance, beauty and luxury, chosen to finish the look.",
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
