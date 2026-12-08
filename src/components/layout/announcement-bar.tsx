"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site, type Announcement } from "@/content/site";

/**
 * Compact dark bar. Messages (edited in Admin → Website Content) rotate one at a time with a cross-fade, pause
 * while a mouse rests on the bar or it has keyboard focus (touch taps don't pause it), and stay on the first message for visitors who prefer reduced motion.
 * The region is shown as plain text: there is only one market until the backend supports more.
 */
export function AnnouncementBar({ messages }: { messages: Announcement[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (messages.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % messages.length), 5000);
    return () => window.clearInterval(t);
  }, [messages.length, paused]);

  if (!messages.length) return null;
  const { region } = site;
  return (
    <div role="region" aria-label="Announcements" className="border-b border-hairline bg-deep text-champagne" onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="container-lux grid h-[34px] grid-cols-[1fr_auto_1fr] items-center text-[12px] tracking-[0.02em]">
        <span aria-hidden />
        <div className="relative h-[34px] w-[min(78vw,520px)] overflow-hidden" aria-live="off">
          {messages.map((m, i) => {
            const on = i === index;
            const cls = `absolute inset-0 flex items-center justify-center whitespace-nowrap transition-[opacity,transform] duration-700 ease-[var(--ease-lux)] ${on ? "opacity-100" : "pointer-events-none translate-y-1.5 opacity-0"}`;
            return m.href ? (
              <Link key={m.text} href={m.href} className={`${cls} underline-offset-4 hover:underline`} tabIndex={on ? 0 : -1} aria-hidden={!on}>
                {m.text}
              </Link>
            ) : (
              <span key={m.text} className={cls} aria-hidden={!on}>
                {m.text}
              </span>
            );
          })}
        </div>
        <p className="hidden justify-self-end text-ink/60 lg:block">
          {region.country} <span className="mx-1.5 text-gold/80">·</span> {region.symbol} {region.currency}
        </p>
      </div>
    </div>
  );
}
