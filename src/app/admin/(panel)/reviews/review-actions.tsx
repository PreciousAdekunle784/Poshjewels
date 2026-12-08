"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { moderateReview } from "@/lib/server/actions/reviews";

export function ReviewActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (d: "approved" | "rejected" | "delete") => start(async () => { const r = await moderateReview([id], d); if (r?.error) window.alert(r.error); router.refresh(); });
  return (
    <span className="flex flex-wrap gap-1.5">
      {status !== "approved" && <button className="adm-btn adm-btn-gold adm-btn-sm" disabled={pending} onClick={() => run("approved")}>Approve &amp; publish</button>}
      {status !== "rejected" && <button className="adm-btn adm-btn-secondary adm-btn-sm" disabled={pending} onClick={() => run("rejected")}>{status === "approved" ? "Unpublish" : "Reject"}</button>}
      <button className="adm-btn adm-btn-danger adm-btn-sm" disabled={pending} onClick={() => window.confirm("Permanently remove this review?") && run("delete")}>Remove</button>
    </span>
  );
}
