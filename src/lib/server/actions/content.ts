"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { authorize, AuthError } from "@/lib/auth/session";
import { audit } from "@/lib/server/audit";
import { SECTIONS } from "@/lib/server/content";

export type ContentState = { error?: string; ok?: string } | undefined;

/** Saves a section as a draft, or publishes it (intent=publish), or discards the draft (intent=discard). */
export async function saveContent(_prev: ContentState, form: FormData): Promise<ContentState> {
  try {
    const admin = await authorize("content");
    const key = String(form.get("key"));
    const section = SECTIONS.find((s) => s.key === key);
    if (!section) return { error: "Unknown section." };
    const intent = String(form.get("intent") ?? "draft");
    if (intent === "discard") {
      const [row] = await db.select().from(schema.siteContent).where(eq(schema.siteContent.key, key));
      if (row?.published) await db.update(schema.siteContent).set({ draft: row.published, updatedAt: new Date() }).where(eq(schema.siteContent.key, key));
      else await db.delete(schema.siteContent).where(eq(schema.siteContent.key, key));
      revalidatePath("/admin/content");
      return { ok: "Draft discarded." };
    }
    const values: Record<string, string> = {};
    for (const f of section.fields) {
      const v = String(form.get(f.name) ?? "").slice(0, f.type === "faq" ? 20000 : 4000);
      if ((f.type === "url" || f.type === "image") && v && !/^(https:\/\/|\/)/.test(v)) return { error: `${f.label}: use a link starting with https:// or /.` };
      if (f.type === "faq") {
        try {
          const items = JSON.parse(v || "[]");
          if (!Array.isArray(items)) throw 0;
        } catch {
          return { error: "The questions couldn't be read." };
        }
      }
      values[f.name] = v.trim();
    }
    const now = new Date();
    const publish = intent === "publish";
    await db
      .insert(schema.siteContent)
      .values({ key, draft: values, published: publish ? values : null, updatedBy: admin.id, publishedAt: publish ? now : null })
      .onConflictDoUpdate({ target: schema.siteContent.key, set: { draft: values, updatedBy: admin.id, updatedAt: now, ...(publish ? { published: values, publishedAt: now } : {}) } });
    await audit(admin.id, publish ? "content.publish" : "content.draft", `${publish ? "Published" : "Saved draft of"} “${section.label}”`, { type: "content", id: key });
    // Always re-render the editor (React resets form fields after an action; they must show the saved values).
    revalidatePath("/admin/content");
    if (publish) revalidatePath("/", "layout");
    return { ok: publish ? "Published. The website now shows these changes." : "Draft saved. It isn't on the website until you publish." };
  } catch (e) {
    return { error: e instanceof AuthError ? e.message : "Couldn't save." };
  }
}
