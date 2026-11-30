"use client";

import Link from "next/link";
import { useStore } from "@/components/state/store-state";
import { CloseIcon } from "@/components/ui/icons";

/** Quiet confirmation for bag and wishlist actions. Sits above the mobile bottom navigation. */
export function ToastHost() {
  const { toast, dismissToast, openBag } = useStore();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--bottom-nav)+env(safe-area-inset-bottom)+12px)] z-[65] flex justify-center px-4 lg:bottom-6 lg:justify-start lg:px-6" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="fade-up pointer-events-auto flex w-full max-w-[420px] items-center gap-4 border border-hairline bg-raised py-3 pl-4 pr-2 text-[13.5px] text-ink shadow-[0_12px_40px_-12px_rgba(9,9,9,0.45)]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
          <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
          {toast.action === "bag" && (
            <button type="button" onClick={() => (dismissToast(), openBag())} className="shrink-0 px-2 py-1 underline underline-offset-4">
              View bag
            </button>
          )}
          {toast.action === "wishlist" && (
            <Link href="/wishlist" onClick={dismissToast} className="shrink-0 px-2 py-1 underline underline-offset-4">
              View
            </Link>
          )}
          <button type="button" onClick={dismissToast} className="flex h-8 w-8 shrink-0 items-center justify-center text-ink/70 hover:text-ink" aria-label="Dismiss">
            <CloseIcon size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
