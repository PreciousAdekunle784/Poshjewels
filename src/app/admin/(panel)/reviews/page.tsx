import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, Card, EmptyState, PageHeader, Pagination, fmtDate } from "@/components/admin/ui";
import { ReviewActions } from "./review-actions";

export const metadata: Metadata = { title: "Reviews" };
const PER = 20;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireAdmin("reviews");
  const sp = await searchParams;
  const status = (["pending", "approved", "rejected"].includes(sp.status ?? "") ? sp.status : "pending") as "pending";
  const page = Math.max(1, Number(sp.page) || 1);
  const [rows, counts] = await Promise.all([
    db.select({ r: schema.reviews, product: schema.products.title, handle: schema.products.handle, productId: schema.products.id }).from(schema.reviews).innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId)).where(eq(schema.reviews.status, status)).orderBy(desc(schema.reviews.createdAt)).limit(PER).offset((page - 1) * PER),
    db.select({ s: schema.reviews.status, n: sql<number>`count(*)::int` }).from(schema.reviews).groupBy(schema.reviews.status),
  ]);
  const n = (s: string) => counts.find((c) => c.s === s)?.n ?? 0;
  return (
    <div className="space-y-5">
      <PageHeader title="Reviews" description="Customer reviews submitted on product pages. Nothing is published until you approve it, and reviews are never written or edited by the store." />
      <Card pad={false}>
        <nav className="flex flex-wrap gap-1 border-b border-adm-line p-4" aria-label="Status">
          {(["pending", "approved", "rejected"] as const).map((s) => (
            <Link key={s} href={`/admin/reviews?status=${s}`} aria-current={status === s ? "page" : undefined} className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${status === s ? "bg-[#16130f] text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
              {s === "pending" ? "Awaiting moderation" : s === "approved" ? "Published" : "Rejected"} ({n(s)})
            </Link>
          ))}
        </nav>
        {rows.length === 0 ? <EmptyState title={status === "pending" ? "Nothing to moderate" : "No reviews here"}>Customers can write reviews on any product page.</EmptyState> : (
          <ul className="divide-y divide-adm-line">
            {rows.map(({ r, product, handle, productId }) => (
              <li key={r.id} className="grid gap-3 p-5 lg:grid-cols-[1fr_auto]">
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="text-[15px] text-gold-deep" aria-label={`${r.rating} stars`}>{"★".repeat(r.rating)}<span className="text-neutral-300">{"★".repeat(5 - r.rating)}</span></span>
                    <span className="font-medium">{r.name}</span>
                    <span className="text-neutral-500">{r.email}</span>
                    {r.verifiedPurchase ? <Badge tone="green">Verified purchase</Badge> : <Badge>Not a verified buyer</Badge>}
                  </p>
                  {r.title && <p className="mt-2 font-medium">{r.title}</p>}
                  <p className="mt-1 whitespace-pre-line text-[14px] text-neutral-700">{r.body}</p>
                  <p className="mt-2 text-[12.5px] text-neutral-500">On <Link href={`/admin/products/${productId}`} className="underline">{product}</Link> · <Link href={`/products/${handle}#reviews`} target="_blank" className="underline">view product ↗</Link> · {fmtDate(r.createdAt, true)}</p>
                </div>
                <ReviewActions id={r.id} status={r.status} />
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(n(status) / PER)} params={{ status }} basePath="/admin/reviews" />
      </Card>
    </div>
  );
}
