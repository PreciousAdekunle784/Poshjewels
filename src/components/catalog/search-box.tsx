"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "@/components/ui/icons";

export function SearchBox({ initial }: { initial: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search");
      }}
      className="flex items-center gap-3 border-b border-obsidian pb-2"
    >
      <SearchIcon className="shrink-0 text-stone" />
      <label htmlFor="q" className="sr-only">
        Search
      </label>
      <input id="q" value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Search jewellery, hair, watches" className="h-11 min-w-0 flex-1 bg-transparent text-[18px] outline-none placeholder:text-stone/70" enterKeyHint="search" />
      <button className="eyebrow">Search</button>
    </form>
  );
}
