"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteProducts, duplicateProduct, setProductStatus } from "@/lib/server/actions/products";

export function ProductActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<unknown>, after?: string) =>
    start(async () => {
      const res = (await fn()) as { error?: string } | undefined;
      if (res?.error) window.alert(res.error);
      if (after) router.push(after);
      router.refresh();
    });
  return (
    <>
      {status === "published" ? (
        <button className="adm-btn adm-btn-secondary" disabled={pending} onClick={() => run(() => setProductStatus([id], "draft"))}>Unpublish</button>
      ) : (
        <button className="adm-btn adm-btn-gold" disabled={pending} onClick={() => run(() => setProductStatus([id], "published"))}>Publish</button>
      )}
      <button className="adm-btn adm-btn-secondary" disabled={pending} onClick={() => run(() => duplicateProduct(id))}>Duplicate</button>
      <button className="adm-btn adm-btn-danger" disabled={pending} onClick={() => window.confirm("Delete this product? If it has been ordered it will be archived instead.") && run(() => deleteProducts([id]), "/admin/products")}>Delete</button>
    </>
  );
}
