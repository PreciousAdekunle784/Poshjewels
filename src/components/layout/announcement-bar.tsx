import { site } from "@/content/site";

export function AnnouncementBar() {
  const [first, ...rest] = site.announcement;
  if (!first) return null;
  return (
    <div className="bg-obsidian text-ivory">
      <div className="container-lux flex h-9 items-center justify-center gap-5 text-[11.5px] tracking-[0.08em]">
        <span>{first}</span>
        {rest.map((m) => (
          <span key={m} className="hidden items-center gap-5 sm:flex">
            <span className="h-3 w-px bg-gold/70" aria-hidden />
            <span className="text-ivory/80">{m}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
