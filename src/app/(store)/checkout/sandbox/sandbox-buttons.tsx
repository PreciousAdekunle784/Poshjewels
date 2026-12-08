"use client";

import { useTransition } from "react";
import { sandboxPayAction } from "@/lib/server/actions/checkout";

export function SandboxButtons({ txRef, disabled }: { txRef: string; disabled: boolean }) {
  const [pending, start] = useTransition();
  const go = (outcome: "pay" | "decline") =>
    start(async () => {
      const res = await sandboxPayAction(txRef, outcome);
      if (res.ok) window.location.assign(res.redirect);
    });
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <button type="button" className="btn btn-dark" disabled={disabled || pending} onClick={() => go("pay")}>
        Pay (test)
      </button>
      <button type="button" className="btn btn-outline" disabled={disabled || pending} onClick={() => go("decline")}>
        Decline (test)
      </button>
    </div>
  );
}
