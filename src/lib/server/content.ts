import "server-only";
import { cache } from "react";
import { db, schema } from "@/db";
import { site as defaults } from "@/content/site";
import type { ImageAsset } from "@/lib/commerce/types";

/**
 * Editable website content. The copy in src/content/site.ts is the default; admins edit sections in
 * Website Content, save drafts, and publish. The storefront reads `getSite()`: the defaults with the
 * published overrides applied. Each section is a flat set of fields so it maps onto a simple form.
 */
export type FieldType = "text" | "textarea" | "image" | "lines" | "url" | "faq";
export type Field = { name: string; label: string; type: FieldType; hint?: string };
export type Section = { key: string; label: string; description: string; fields: Field[] };
type Values = Record<string, string>;

const img = (a: ImageAsset) => a.src ?? "";
const asImage = (url: string, alt: string, prev: ImageAsset): ImageAsset => (url ? { ...prev, src: url, alt: alt || prev.alt, brief: alt || prev.alt, temporary: url.includes("images.unsplash.com"), position: url === prev.src ? prev.position : undefined } : { ...prev, src: undefined });
const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

export const SECTIONS: Section[] = [
  {
    key: "announcement",
    label: "Announcement bar",
    description: "The rotating messages in the black strip at the top of every page. One message per line; add “ | /link” to make it a link.",
    fields: [{ name: "messages", label: "Messages", type: "lines", hint: "e.g. New in: jewellery, watches and accessories | /new-arrivals" }],
  },
  {
    key: "hero",
    label: "Homepage hero",
    description: "The first thing visitors see.",
    fields: [
      { name: "eyebrow", label: "Small line above the headline", type: "text" },
      { name: "headline", label: "Headline (one line per row; wrap a word in *asterisks* for gold italic)", type: "lines" },
      { name: "subline", label: "Line under the headline", type: "text" },
      { name: "copy", label: "Supporting text", type: "textarea" },
      { name: "primaryLabel", label: "Main button text", type: "text" },
      { name: "primaryHref", label: "Main button link", type: "url" },
      { name: "secondaryLabel", label: "Second button text", type: "text" },
      { name: "secondaryHref", label: "Second button link", type: "url" },
      { name: "strapline", label: "Strip under the hero (one item per line)", type: "lines" },
      { name: "image", label: "Desktop image", type: "image" },
      { name: "mobileImage", label: "Mobile image (portrait)", type: "image" },
      { name: "imageAlt", label: "Image description", type: "text" },
    ],
  },
  {
    key: "jewelEdit",
    label: "Promotional banner: The Jewel Edit",
    description: "Featured jewellery collection banner on the homepage.",
    fields: [
      { name: "eyebrow", label: "Small heading", type: "text" },
      { name: "title", label: "Title (*word* for gold italic)", type: "text" },
      { name: "copy", label: "Text", type: "textarea" },
      { name: "ctaLabel", label: "Button text", type: "text" },
      { name: "ctaHref", label: "Button link", type: "url" },
      { name: "image", label: "Main image", type: "image" },
      { name: "detail", label: "Detail image", type: "image" },
      { name: "detailLabel", label: "Detail link text", type: "text" },
      { name: "detailHref", label: "Detail link", type: "url" },
    ],
  },
  {
    key: "hairEdit",
    label: "Promotional banner: The Hair Edit",
    description: "Featured hair collection banner on the homepage.",
    fields: [
      { name: "eyebrow", label: "Small heading", type: "text" },
      { name: "title", label: "Title (*word* for gold italic)", type: "text" },
      { name: "copy", label: "Text", type: "textarea" },
      { name: "ctaLabel", label: "Button text", type: "text" },
      { name: "ctaHref", label: "Button link", type: "url" },
      { name: "image", label: "Main image", type: "image" },
      { name: "detail", label: "Detail image", type: "image" },
    ],
  },
  {
    key: "promise",
    label: "Brand promise: Quality & Durability",
    description: "The brand promise section (homepage and Our story), and its three pillars.",
    fields: [
      { name: "eyebrow", label: "Small heading", type: "text" },
      { name: "title", label: "Title", type: "text" },
      { name: "intro", label: "Introduction", type: "textarea" },
      { name: "p1Title", label: "Pillar 1 title", type: "text" },
      { name: "p1Text", label: "Pillar 1 text", type: "textarea" },
      { name: "p2Title", label: "Pillar 2 title", type: "text" },
      { name: "p2Text", label: "Pillar 2 text", type: "textarea" },
      { name: "p3Title", label: "Pillar 3 title", type: "text" },
      { name: "p3Text", label: "Pillar 3 text", type: "textarea" },
    ],
  },
  {
    key: "family",
    label: "Customer philosophy & vision",
    description: "“One big family” and the vision statement.",
    fields: [
      { name: "eyebrow", label: "Small heading", type: "text" },
      { name: "headline", label: "Headline", type: "text" },
      { name: "body", label: "Main text", type: "textarea" },
      { name: "note", label: "Second paragraph", type: "textarea" },
      { name: "image", label: "Portrait image", type: "image" },
      { name: "detail", label: "Detail image", type: "image" },
      { name: "visionHeadline", label: "Vision headline", type: "text" },
      { name: "visionBody", label: "Vision text", type: "textarea" },
    ],
  },
  {
    key: "about",
    label: "About us / Our story",
    description: "The Our story page.",
    fields: [
      { name: "headline", label: "Headline", type: "text" },
      { name: "intro", label: "Introduction", type: "textarea" },
      { name: "story", label: "Story (separate paragraphs with a blank line)", type: "textarea" },
      { name: "quote", label: "Pull quote", type: "text" },
      { name: "image", label: "Main image", type: "image" },
      { name: "detail", label: "Detail image", type: "image" },
    ],
  },
  { key: "faq", label: "Frequently asked questions", description: "Shown on the homepage. Keep answers to what is true today.", fields: [{ name: "items", label: "Questions", type: "faq" }] },
  {
    key: "contact",
    label: "Contact information & social media",
    description: "Shown in the footer and on the Contact page. Leave blank to hide.",
    fields: [
      { name: "email", label: "Customer service email", type: "text" },
      { name: "phone", label: "Phone / WhatsApp", type: "text" },
      { name: "instagram", label: "Instagram profile URL", type: "url" },
      { name: "instagramHandle", label: "Instagram handle (shows the homepage gallery)", type: "text", hint: "Without the @. The gallery only appears once this is set." },
      { name: "tiktok", label: "TikTok profile URL", type: "url" },
      { name: "facebook", label: "Facebook page URL", type: "url" },
      { name: "blurb", label: "Footer statement", type: "textarea" },
    ],
  },
];

/** Current site values as flat form fields (the defaults). */
export function defaultValues(key: string, s = defaults): Values {
  switch (key) {
    case "announcement":
      return { messages: s.announcement.map((a) => (a.href ? `${a.text} | ${a.href}` : a.text)).join("\n") };
    case "hero":
      return { eyebrow: s.hero.eyebrow, headline: s.hero.headline.join("\n"), subline: s.hero.subline, copy: s.hero.copy, primaryLabel: s.hero.primary.label, primaryHref: s.hero.primary.href, secondaryLabel: s.hero.secondary.label, secondaryHref: s.hero.secondary.href, strapline: s.hero.strapline.join("\n"), image: img(s.hero.image), mobileImage: img(s.hero.mobileImage), imageAlt: s.hero.image.alt };
    case "jewelEdit": {
      const e = s.edits.jewel;
      return { eyebrow: e.eyebrow, title: e.title, copy: e.copy, ctaLabel: e.cta.label, ctaHref: e.cta.href, image: img(e.image), detail: img(e.detail), detailLabel: e.detailLink.label, detailHref: e.detailLink.href };
    }
    case "hairEdit": {
      const e = s.edits.hair;
      return { eyebrow: e.eyebrow, title: e.title, copy: e.copy, ctaLabel: e.cta.label, ctaHref: e.cta.href, image: img(e.image), detail: img(e.detail) };
    }
    case "promise": {
      const p = s.brand.promise, pl = s.brand.pillars;
      return { eyebrow: p.eyebrow, title: p.title, intro: p.intro, p1Title: pl[0].title, p1Text: pl[0].text, p2Title: pl[1].title, p2Text: pl[1].text, p3Title: pl[2].title, p3Text: pl[2].text };
    }
    case "family": {
      const f = s.brand.family, v = s.brand.vision;
      return { eyebrow: f.eyebrow, headline: f.headline, body: f.body, note: f.note, image: img(f.image), detail: img(f.detail), visionHeadline: v.headline, visionBody: v.body };
    }
    case "about":
      return { headline: s.about.headline, intro: s.about.intro, story: s.about.story.join("\n\n"), quote: s.about.quote, image: img(s.about.image), detail: img(s.about.detail) };
    case "faq":
      return { items: JSON.stringify(s.faq.map((f) => ({ q: f.q, a: f.a }))) };
    case "contact":
      return { email: s.footer.contact.email, phone: s.footer.contact.phone, instagram: s.footer.social.instagram, instagramHandle: s.instagram.handle, tiktok: s.footer.social.tiktok, facebook: s.footer.social.facebook, blurb: s.footer.blurb };
    default:
      return {};
  }
}

type Site = typeof defaults;

function apply(s: Site, key: string, v: Values): Site {
  const t = (k: string, fallback: string) => (v[k] !== undefined ? v[k] : fallback);
  switch (key) {
    case "announcement":
      return {
        ...s,
        announcement: lines(t("messages", "")).map((l) => {
          const [text, href] = l.split("|").map((x) => x.trim());
          return href ? { text, href } : { text };
        }),
      };
    case "hero":
      return {
        ...s,
        hero: {
          ...s.hero,
          eyebrow: t("eyebrow", s.hero.eyebrow),
          headline: v.headline !== undefined ? lines(v.headline) : s.hero.headline,
          subline: t("subline", s.hero.subline),
          copy: t("copy", s.hero.copy),
          primary: { label: t("primaryLabel", s.hero.primary.label), href: t("primaryHref", s.hero.primary.href) },
          secondary: { ...s.hero.secondary, label: t("secondaryLabel", s.hero.secondary.label), href: t("secondaryHref", s.hero.secondary.href) },
          strapline: v.strapline !== undefined ? lines(v.strapline) : s.hero.strapline,
          image: v.image !== undefined ? asImage(v.image, v.imageAlt ?? "", s.hero.image) : s.hero.image,
          mobileImage: v.mobileImage !== undefined ? asImage(v.mobileImage || v.image || "", v.imageAlt ?? "", s.hero.mobileImage) : s.hero.mobileImage,
        },
      };
    case "jewelEdit": {
      const e = s.edits.jewel;
      return { ...s, edits: { ...s.edits, jewel: { ...e, eyebrow: t("eyebrow", e.eyebrow), title: t("title", e.title), copy: t("copy", e.copy), cta: { label: t("ctaLabel", e.cta.label), href: t("ctaHref", e.cta.href) }, image: v.image !== undefined ? asImage(v.image, "", e.image) : e.image, detail: v.detail !== undefined ? asImage(v.detail, "", e.detail) : e.detail, detailLink: { label: t("detailLabel", e.detailLink.label), href: t("detailHref", e.detailLink.href) } } } };
    }
    case "hairEdit": {
      const e = s.edits.hair;
      return { ...s, edits: { ...s.edits, hair: { ...e, eyebrow: t("eyebrow", e.eyebrow), title: t("title", e.title), copy: t("copy", e.copy), cta: { label: t("ctaLabel", e.cta.label), href: t("ctaHref", e.cta.href) }, image: v.image !== undefined ? asImage(v.image, "", e.image) : e.image, detail: v.detail !== undefined ? asImage(v.detail, "", e.detail) : e.detail } } };
    }
    case "promise": {
      const b = s.brand;
      return {
        ...s,
        brand: {
          ...b,
          promise: { ...b.promise, eyebrow: t("eyebrow", b.promise.eyebrow), title: t("title", b.promise.title), intro: t("intro", b.promise.intro) },
          pillars: [1, 2, 3].map((n, i) => ({ title: t(`p${n}Title`, b.pillars[i].title), text: t(`p${n}Text`, b.pillars[i].text) })),
        },
      };
    }
    case "family": {
      const b = s.brand;
      return {
        ...s,
        brand: {
          ...b,
          family: { ...b.family, eyebrow: t("eyebrow", b.family.eyebrow), headline: t("headline", b.family.headline), body: t("body", b.family.body), note: t("note", b.family.note), image: v.image !== undefined ? asImage(v.image, "", b.family.image) : b.family.image, detail: v.detail !== undefined ? asImage(v.detail, "", b.family.detail) : b.family.detail },
          vision: { ...b.vision, headline: t("visionHeadline", b.vision.headline), body: t("visionBody", b.vision.body) },
        },
      };
    }
    case "about":
      return { ...s, about: { ...s.about, headline: t("headline", s.about.headline), intro: t("intro", s.about.intro), story: v.story !== undefined ? v.story.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : s.about.story, quote: t("quote", s.about.quote), image: v.image !== undefined ? asImage(v.image, "", s.about.image) : s.about.image, detail: v.detail !== undefined ? asImage(v.detail, "", s.about.detail) : s.about.detail } };
    case "faq": {
      try {
        const items = JSON.parse(v.items ?? "[]") as { q: string; a: string }[];
        return { ...s, faq: items.filter((i) => i.q?.trim() && i.a?.trim()).map((i) => ({ q: i.q.trim(), a: i.a.trim() })) };
      } catch {
        return s;
      }
    }
    case "contact":
      return {
        ...s,
        instagram: { ...s.instagram, handle: t("instagramHandle", s.instagram.handle).replace(/^@/, "") },
        footer: { ...s.footer, blurb: t("blurb", s.footer.blurb), contact: { email: t("email", s.footer.contact.email), phone: t("phone", s.footer.contact.phone) }, social: { instagram: t("instagram", s.footer.social.instagram), tiktok: t("tiktok", s.footer.social.tiktok), facebook: t("facebook", s.footer.social.facebook) } },
      };
    default:
      return s;
  }
}

/** The site content the storefront renders: defaults + published edits. One query per request. */
export const getSite = cache(async (): Promise<Site> => {
  let s: Site = defaults;
  try {
    const rows = await db.select({ key: schema.siteContent.key, published: schema.siteContent.published }).from(schema.siteContent);
    for (const r of rows) if (r.published) s = apply(s, r.key, r.published as Values);
  } catch (e) {
    console.error("content load failed; using defaults", e);
  }
  return s;
});
