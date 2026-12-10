"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProducts, setProductStatus } from "@/lib/server/actions/products";
import { Badge } from "./ui";

export type ProductRow = { id: number; title: string; image: string | null; category: string; status: string; isSample: boolean; price: string; available: number; variants: number; sold: number; created: string; flags: string[] };

/** Product table with row selection and bulk actions. */
export function ProductListClient({ rows }: { rows: ProductRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<number[]>([]);
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [pending, start] = useTransition();
  const all = rows.length > 0 && selected.length === rows.length;
  const run = (fn: () => Promise<{ error?: string; ok?: string } | unknown>) =>
    start(async () => {
      const res = (await fn()) as { error?: string; ok?: string };
      setMsg(res);
      setSelected([]);
      router.refresh();
    });
  return (
    <div>
      {(selected.length > 0 || msg) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-adm-line bg-[#fbfaf7] px-4 py-2.5 text-[13px]">
          {selected.length > 0 && (
            <>
              <span className="font-medium">{selected.length} selected</span>
              <button disabled={pending} className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => run(() => setProductStatus(selected, "published"))}>Publish</button>
              <button disabled={pending} className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => run(() => setProductStatus(selected, "draft"))}>Unpublish</button>
              <button disabled={pending} className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => run(() => setProductStatus(selected, "archived"))}>Archive</button>
              <button disabled={pending} className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => window.confirm(`Delete ${selected.length} product(s)? Products that have been ordered are archived instead.`) && run(() => deleteProducts(selected))}>Delete</button>
            </>
          )}
          {msg?.ok && <span className="text-emerald-800">{msg.ok}</span>}
          {msg?.error && <span className="text-red-700">{msg.error}</span>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="adm-table min-w-[900px]">
          <thead>
            <tr>
              <th className="w-8"><input type="checkbox" aria-label="Select all" className="h-4 w-4 accent-[#16130f]" checked={all} onChange={() => setSelected(all ? [] : rows.map((r) => r.id))} /></th>
              <th>Product</th>
              <th>Category</th>
              <th>Status</th>
              <th>Price</th>
              <th>Available</th>
              <th>Sold</th>
              <th>Added</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><input type="checkbox" aria-label={`Select ${r.title}`} className="h-4 w-4 accent-[#16130f]" checked={selected.includes(r.id)} onChange={() => setSelected((s) => (s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id]))} /></td>
                <td>
                  <Link href={`/admin/products/${r.id}`} className="flex items-center gap-3">
                    <span className="h-12 w-10 shrink-0 overflow-hidden rounded bg-neutral-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {r.image && <img src={r.image.includes("images.unsplash.com") ? `${r.image}?w=80&q=50&auto=format` : r.image.startsWith("/media/") ? `${r.image}?w=128` : r.image} alt="" className="h-full w-full object-cover" />}
                    </span>
                    <span>
                      <span className="block font-medium hover:underline">{r.title}</span>
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {r.isSample && <Badge tone="amber">Sample</Badge>}
                        {r.flags.map((f) => <Badge key={f} tone="gold">{f}</Badge>)}
                        {r.variants > 1 && <span className="text-[12px] text-neutral-500">{r.variants} variants</span>}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="text-neutral-600">{r.category}</td>
                <td><Badge tone={r.status === "published" ? "green" : r.status === "draft" ? "gray" : "violet"}>{r.status === "published" ? "Published" : r.status === "draft" ? "Draft" : "Archived"}</Badge></td>
                <td className="tabular-nums">{r.price}</td>
                <td>{r.available <= 0 ? <Badge tone="red">Out of stock</Badge> : <span className="tabular-nums">{r.available}</span>}</td>
                <td className="tabular-nums text-neutral-600">{r.sold}</td>
                <td className="whitespace-nowrap text-neutral-600">{r.created}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
