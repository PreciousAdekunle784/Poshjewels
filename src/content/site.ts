/**
 * Editable site content: homepage copy and campaign image slots.
 * Kept out of components so it can later come from a CMS or the commerce backend.
 * Image slots have no `src` yet: they render as marked temporary placeholders carrying the shot
 * brief. Add `src` (a file in /public or an allowed remote host) when real photography arrives.
 * Contact details and social handles are intentionally blank until the brand supplies them.
 */
import type { ImageAsset } from "@/lib/commerce/types";

const slot = (brief: string, tone: ImageAsset["tone"], alt: string, width = 2400, height = 1600): ImageAsset => ({ brief, tone, alt, width, height });

export const site = {
  name: "POSH JEWEL",

  announcement: ["New season pieces are arriving weekly", "Jewellery · Hair · Wristwatches"],

  hero: {
    eyebrow: "The new season",
    headline: "The finishing *touch.*",
    copy: "Jewellery, hair and timepieces chosen to complete the way you dress.",
    cta: { label: "Shop the collection", href: "/new-arrivals" },
    image: slot(
      "Hero campaign: model in black tailoring against a warm ivory wall — gold layered necklaces, a slim gold watch and long glossy hair. Subject on the right third, space on the left for the headline.",
      "sand",
      "Model in black tailoring wearing gold jewellery and a gold watch",
      2880,
      1800,
    ),
    mobileImage: slot(
      "Hero campaign, portrait crop: same model, framed chest-up, jewellery and watch visible, clear space at the bottom for text.",
      "sand",
      "Model wearing gold jewellery and a gold watch",
      1290,
      1900,
    ),
  },

  story: {
    eyebrow: "The house of Posh Jewel",
    headline: "Chosen to be *worn,* not kept for best.",
    body: "Every piece is selected for how it looks on, how it feels through the day and how it sits with everything else you wear. Jewellery, hair and watches, considered together.",
    cta: { label: "About Posh Jewel", href: "/about" },
    image: slot("Brand story: hands fastening a gold watch over a sleeve, a necklace resting on the dresser, soft morning light", "ivory", "Hands fastening a gold watch", 1600, 2000),
    detail: slot("Detail: jewellery laid out on a dresser beside a hair brush and a watch box", "sand", "Jewellery laid out on a dresser", 1200, 1500),
  },

  promo: {
    eyebrow: "The watch edit",
    headline: "Slim cases, *quiet* confidence.",
    copy: "Dress watches and everyday steel for women and men.",
    cta: { label: "Explore wristwatches", href: "/shop/wristwatches" },
    image: slot("Promotional campaign: two wrists side by side — a gold mesh women's watch and a steel men's watch — on black, single hard light", "obsidian", "Women's and men's watches side by side", 2880, 1400),
  },

  instagram: {
    handle: "", // e.g. "poshjewel" — leave blank until confirmed
    tiles: [
      slot("Instagram: mirror selfie, gold necklaces with a white tee", "sand", "Instagram post", 1080, 1080),
      slot("Instagram: wig styled in a car, golden hour", "charcoal", "Instagram post", 1080, 1080),
      slot("Instagram: watch and bracelet stack on a café table", "obsidian", "Instagram post", 1080, 1080),
      slot("Instagram: unboxing a gift set on bedding", "ivory", "Instagram post", 1080, 1080),
      slot("Instagram: close-up of hoops and a sleek bun", "sand", "Instagram post", 1080, 1080),
      slot("Instagram: men's watch with a rolled shirt sleeve", "obsidian", "Instagram post", 1080, 1080),
    ],
  },

  newsletter: {
    headline: "First to know.",
    copy: "New arrivals, restocks and the occasional edit. No noise.",
  },

  footer: {
    blurb: "Jewellery, hair and wristwatches, chosen to finish the look.",
    contact: { email: "", phone: "" }, // supplied by the brand
  },
};
