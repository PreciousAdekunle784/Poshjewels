"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteCoupon } from "@/lib/server/actions/coupons";

export function DeleteCoupon({ id }: { id: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button className="adm-btn adm-btn-danger" disabled={pending} onClick={() => window.confirm("Delete this coupon? Used coupons are disabled instead.") && start(async () => { const r = await deleteCoupon(id); window.alert(r?.ok ?? r?.error); router.push("/admin/coupons"); router.refresh(); })}>
      Delete
    </button>
  );
}
