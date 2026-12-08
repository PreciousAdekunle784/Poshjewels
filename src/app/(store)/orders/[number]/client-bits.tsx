"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/state/store-state";
import { recheckPaymentAction } from "@/lib/server/actions/checkout";

/** Empties the bag once the order is confirmed paid. */
export function ClearBagWhenPaid({ paid }: { paid: boolean }) {
  const { ready, clearBag } = useStore();
  useEffect(() => {
    if (paid && ready) clearBag();
  }, [paid, ready, clearBag]);
  return null;
}

/** Re-checks a pending payment with the provider, then refreshes; polls a few times automatically. */
export function RecheckPayment({ number, token }: { number: string; token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const check = () =>
    start(async () => {
      await recheckPaymentAction(number, token);
      router.refresh();
    });
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (++n > 6) return clearInterval(t);
      check();
    }, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <button type="button" onClick={check} disabled={pending} className="btn btn-outline mt-7">
      {pending ? "Checking…" : "Check payment status"}
    </button>
  );
}
