"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteAllSamples } from "@/lib/server/actions/products";

/** Reminder that development sample products exist, with a one-click removal before launch. */
export function SamplesBanner({ count }: { count: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-900">
      <span>
        <strong>{count} sample products</strong> from development are in the catalogue (marked &ldquo;Sample&rdquo;). Remove them before launch so only real products are shown.
      </span>
      <span className="flex gap-2">
        <a href="/admin/products?samples=1" className="adm-btn adm-btn-secondary adm-btn-sm">Show samples</a>
        <button
          className="adm-btn adm-btn-danger adm-btn-sm"
          disabled={pending}
          onClick={() =>
            window.confirm("Delete all sample products? Any that appear in orders are archived instead.") &&
            start(async () => {
              const res = (await deleteAllSamples()) as { ok?: string; error?: string };
              router.push(`/admin/products?deleted=${encodeURIComponent(res.ok ?? res.error ?? "")}`);
              router.refresh();
            })
          }
        >
          {pending ? "Removing…" : "Delete all samples"}
        </button>
      </span>
    </div>
  );
}
