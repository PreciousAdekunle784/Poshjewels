import type { Metadata } from "next";
import Link from "next/link";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { SECTIONS, defaultValues } from "@/lib/server/content";
import { Badge, Card, Notice, PageHeader, fmtDate } from "@/components/admin/ui";
import { SectionForm } from "./section-form";

export const metadata: Metadata = { title: "Website Content" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  await requireAdmin("content");
  const { section = SECTIONS[1].key } = await searchParams;
  const rows = await db.select().from(schema.siteContent);
  const current = SECTIONS.find((s) => s.key === section) ?? SECTIONS[1];
  const row = rows.find((r) => r.key === current.key);
  const values = { ...defaultValues(current.key), ...((row?.draft as Record<string, string>) ?? {}) };
  const hasDraft = Boolean(row && JSON.stringify(row.draft) !== JSON.stringify(row.published));
  return (
    <div className="space-y-5">
      <PageHeader title="Website Content" description="Edit the words and images on the website without touching code. Save a draft while you work; publish to put it live." actions={<Link href="/" target="_blank" className="adm-btn adm-btn-secondary">View website ↗</Link>} />
      <Notice tone="info">
        New arrivals, best sellers and featured products are chosen on each product (Products → edit → Merchandising). Keep the brand promise, Quality &amp; Durability, at the heart of what you write, and only state what is true.
      </Notice>
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav className="adm-card h-fit p-2" aria-label="Content sections">
          {SECTIONS.map((s) => {
            const r = rows.find((x) => x.key === s.key);
            const draft = r && JSON.stringify(r.draft) !== JSON.stringify(r.published);
            return (
              <Link key={s.key} href={`/admin/content?section=${s.key}`} aria-current={s.key === current.key ? "page" : undefined} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[13.5px] ${s.key === current.key ? "bg-[#16130f] text-white" : "hover:bg-neutral-100"}`}>
                <span>{s.label}</span>
                {draft ? <Badge tone="amber">Draft</Badge> : r?.published ? <span className={`text-[11px] ${s.key === current.key ? "text-white/70" : "text-neutral-500"}`}>edited</span> : null}
              </Link>
            );
          })}
        </nav>
        <Card title={current.label} actions={row?.publishedAt ? <span className="text-[12.5px] text-neutral-500">Last published {fmtDate(row.publishedAt, true)}</span> : <span className="text-[12.5px] text-neutral-500">Showing the original website copy</span>}>
          <p className="mb-5 text-[13.5px] text-neutral-600">{current.description}</p>
          {hasDraft && <div className="mb-4"><Notice tone="warn">You have unpublished changes in this section.</Notice></div>}
          <SectionForm key={current.key + (row?.updatedAt?.toISOString() ?? "")} sectionKey={current.key} fields={current.fields} values={values} hasDraft={hasDraft} />
        </Card>
      </div>
    </div>
  );
}
