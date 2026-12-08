import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { CouponForm } from "@/components/admin/coupon-form";
import { couponPickers } from "../data";

export const metadata: Metadata = { title: "Create coupon" };

export default async function NewCouponPage() {
  await requireAdmin("coupons");
  return (
    <div>
      <PageHeader title="Create coupon" back={{ href: "/admin/coupons", label: "Coupons" }} />
      <CouponForm {...await couponPickers()} />
    </div>
  );
}
