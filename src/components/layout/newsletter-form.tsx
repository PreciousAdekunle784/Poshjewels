"use client";

import { useState } from "react";

export function NewsletterForm({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, setPending] = useState(false);
  const onDark = tone === "dark";
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const email = String(new FormData(form).get("email") ?? "");
        setPending(true);
        try {
          const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
          const data = await res.json();
          setState({ ok: Boolean(data.ok), message: data.message });
          if (data.ok) form.reset();
        } catch {
          setState({ ok: false, message: "Something went wrong. Please try again." });
        } finally {
          setPending(false);
        }
      }}
      className="w-full"
    >
      <div className={`flex border-b ${onDark ? "border-ivory/40 focus-within:border-ivory" : "border-obsidian/40 focus-within:border-obsidian"}`}>
        <label htmlFor={`nl-${tone}`} className="sr-only">
          Email address
        </label>
        <input
          id={`nl-${tone}`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          className={`h-12 min-w-0 flex-1 bg-transparent text-[16px] outline-none ${onDark ? "placeholder:text-ivory/50" : "placeholder:text-stone"}`}
        />
        <button type="submit" disabled={pending} className={`shrink-0 pl-4 text-[14px] transition-colors disabled:opacity-50 ${onDark ? "text-gold hover:text-ivory" : "hover:text-stone"}`}>
          {pending ? "Sending…" : "Subscribe"}
        </button>
      </div>
      <p role="status" className={`mt-3 min-h-[1.25rem] text-[13px] ${onDark ? "text-ivory/75" : "text-stone"}`}>
        {state?.message}
      </p>
    </form>
  );
}
