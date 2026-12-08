"use client";

import { useEffect, useRef, useState } from "react";

type Point = { key: string; revenue: number; orders: number };

const label = (key: string, bucket: string) => {
  const [date, hour] = key.split("T");
  const d = new Date(date + "T12:00:00Z");
  if (bucket === "hour") return `${hour}:00`;
  if (bucket === "month") return d.toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });
  if (bucket === "week") return `w/c ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
};

/** Revenue bars with a paid-orders line; hover or focus a bar for exact figures. */
export function RevenueChart({ data, bucket, currency = "GBP", height = 260 }: { data: Point[]; bucket: string; currency?: string; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the container's real pixel width so text stays legible on phones.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(1000);
  const empty = data.every((d) => d.revenue === 0 && d.orders === 0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [empty]);
  const money = (pence: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: pence % 100 ? 2 : 0 }).format(pence / 100);
  const maxRev = Math.max(1, ...data.map((d) => d.revenue));
  const maxOrd = Math.max(1, ...data.map((d) => d.orders));
  const H = W < 600 ? Math.min(height, 200) : height, padL = 56, padB = 28, padT = 12;
  const iw = W - padL - 8, ih = H - padB - padT;
  const bw = iw / Math.max(1, data.length);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round((maxRev * t) / 100) * 100);
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 80)));
  const total = data.reduce((n, d) => n + d.revenue, 0);
  if (empty) {
    return <div ref={box} className="flex items-center justify-center rounded-lg border border-dashed border-adm-line text-[13.5px] text-neutral-500" style={{ height }}>No paid orders in this period yet.</div>;
  }
  const line = data.map((d, i) => `${i ? "L" : "M"}${padL + i * bw + bw / 2},${padT + ih - (d.orders / maxOrd) * ih}`).join(" ");
  const h = hover !== null ? data[hover] : null;
  return (
    <div className="relative" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Revenue chart: ${money(total)} over ${data.length} periods`}>
        {ticks.map((t, i) => {
          const y = padT + ih - (t / maxRev) * ih;
          return (
            <g key={i}>
              <line x1={padL} x2={W - 8} y1={y} y2={y} stroke="#efe9de" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#8a8174">
                {money(t)}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const bh = Math.max(d.revenue > 0 ? 2 : 0, (Math.max(0, d.revenue) / maxRev) * ih);
          return (
            <g key={d.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${label(d.key, bucket)}: ${money(d.revenue)}, ${d.orders} orders`}>
              <rect x={padL + i * bw} y={padT} width={bw} height={ih} fill="transparent" />
              <rect x={padL + i * bw + bw * 0.18} y={padT + ih - bh} width={bw * 0.64} height={bh} rx={Math.min(3, bw * 0.2)} fill={hover === i ? "#b8922a" : "#d4af37"} />
              {i % every === 0 && (
                <text x={padL + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#8a8174">
                  {label(d.key, bucket)}
                </text>
              )}
            </g>
          );
        })}
        <path d={line} fill="none" stroke="#16130f" strokeWidth="1.5" strokeDasharray="4 3" pointerEvents="none" />
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-2 rounded-lg bg-[#16130f] px-3 py-2 text-[12.5px] text-white shadow-lg" style={{ left: `clamp(8px, ${((padL + (hover! + 0.5) * bw) / W) * 100}% - 70px, calc(100% - 160px))` }}>
          <p className="font-medium">{label(h.key, bucket)}</p>
          <p>{money(h.revenue)} revenue</p>
          <p className="text-white/70">{h.orders} paid order{h.orders === 1 ? "" : "s"}</p>
        </div>
      )}
      <p className="mt-2 flex gap-5 text-[12px] text-neutral-500">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-gold" /> Net revenue</span>
        <span className="flex items-center gap-1.5"><span className="h-0 w-4 border-t border-dashed border-[#16130f]" /> Paid orders</span>
      </p>
    </div>
  );
}
