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
  name: "POSH JEWEL",

  /** Official logo. Add `src` (e.g. "/brand/logo.svg") with its intrinsic size to replace the typographic wordmark. */
  logo: { src: "", width: 160, height: 32 } as { src: string; width: number; height: number },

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

  hero: {
    eyebrow: "Jewellery · Hair · Wristwatches",
    headline: "The finishing *touch.*",
    copy: "Fine jewellery, natural-texture hair and refined watches, chosen to complete the way you dress.",
    cta: { label: "Shop new arrivals", href: "/new-arrivals" },
    image: stock("1633810542706-90e5ff7557be", "Model in black wearing a gold chain necklace and bracelet", 1600, 2000, "50% 30%"),
    mobileImage: stock("1633810542706-90e5ff7557be", "Model in black wearing a gold chain necklace and bracelet", 1200, 1500, "50% 22%"),
    /** Small images for the hero's department index, one per department handle. */
    departmentImages: {
      jewellery: stock("1620656798579-1984d9e87df7", "Gold pendant necklace and ring", 300, 380, "55% 50%"),
      hair: stock("1611601322175-ef8ec8c85f01", "Long curly hair", 300, 380, "50% 25%"),
      wristwatches: stock("1524592094714-0f0654e20314", "Rose-gold watch", 300, 380, "58% 50%"),
    } as Record<string, ImageAsset>,
  },

  /** Homepage department sections: copy only; images and categories come from the catalogue. */
  departments: {
    jewellery: { headline: "Fine detail, made to be *layered.*", copy: "Necklaces, earrings, rings and bracelets chosen to be layered, gifted and worn every day.", feature: "necklaces" },
    hair: { headline: "Texture, worn with *confidence.*", copy: "Wigs, bundles, closures and frontals in natural textures and lengths, with the care pieces to keep them at their best." },
    wristwatches: { headline: "Slim cases, *quiet* confidence.", copy: "Dress watches and everyday steel for women and men." },
  } as Record<string, { headline: string; copy: string; feature?: string }>,

  /** Brand storytelling. Deliberately limited to what the brand does; no invented history or claims. */
  story: {
    eyebrow: "Posh Jewel",
    headline: "Chosen to be *worn,* not kept for best.",
    body: "Every piece is selected for how it looks on, how it feels through the day and how it sits with everything else you wear. Jewellery, hair and watches, considered together.",
    cta: { label: "About Posh Jewel", href: "/about" },
    image: stock("1590548784585-643d2b9f2925", "Fine gold necklaces layered over an olive top", 1400, 1750),
    detail: stock("1631965004544-1762fc696476", "Gold pendants resting in an open palm", 900, 1200),
  },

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
    blurb: "Jewellery, hair and wristwatches, chosen to finish the look.",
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
