"use client";

import { useState } from "react";

/** Single image picker: upload (or paste a URL), with preview. Writes the URL into a named input. */
export function ImageField({ name, defaultValue, scope = "content", label = "Image" }: { name: string; defaultValue?: string | null; scope?: "content" | "products"; label?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/admin/uploads?scope=${scope}`, { method: "POST", body: fd });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (data.url) setUrl(data.url);
    else setError(data.error ?? "Upload failed.");
    setBusy(false);
  };
  const preview = url && (url.includes("images.unsplash.com") ? `${url}?w=240&q=50&auto=format` : url);
  return (
    <div>
      <span className="adm-label">{label}</span>
      <div className="flex items-start gap-3">
        <span className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-adm-line bg-neutral-50 text-[11px] text-neutral-400">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : "None"}
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} className="adm-input text-[12.5px]" placeholder="Upload, or paste an image URL" aria-label={`${label} URL`} />
          <div className="flex gap-2">
            <label className={`adm-btn adm-btn-secondary adm-btn-sm cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
              {busy ? "Uploading…" : "Upload"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            {url && <button type="button" className="adm-btn adm-btn-sm text-red-700" onClick={() => setUrl("")}>Remove</button>}
          </div>
          {error && <p className="text-[12.5px] text-red-700">{error}</p>}
        </div>
      </div>
    </div>
  );
}
