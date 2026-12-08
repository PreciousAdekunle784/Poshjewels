"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { saveProduct, type ProductPayload } from "@/lib/server/actions/products";
import { FormMessage, SubmitButton } from "./form-bits";

type Cat = { id: number; name: string; children: { id: number; name: string }[] };
type VariantRow = { id: number | null; optionValues: Record<string, string>; sku: string; price: string; salePrice: string; stock: string; lowStockThreshold: string; active: boolean; reserved: number };
type ImageRow = { url: string; alt: string; position: string };

const toPounds = (p: number | null | undefined) => (p === null || p === undefined ? "" : (p / 100).toFixed(2).replace(/\.00$/, ""));
const toPence = (s: string) => (s.trim() === "" ? null : Math.round(Number(s.replace(/[£,\s]/g, "")) * 100));
const OPTION_PRESETS = ["Colour", "Size", "Material", "Design", "Length", "Density", "Strap", "Finish"];

function combos(options: { name: string; values: string[] }[]): Record<string, string>[] {
  return options.reduce<Record<string, string>[]>((acc, o) => acc.flatMap((c) => o.values.map((v) => ({ ...c, [o.name]: v }))), [{}]);
}

export type EditorInitial = Omit<ProductPayload, "variants" | "images"> & {
  images: { url: string; alt: string; position: string | null }[];
  variants: { id: number | null; optionValues: Record<string, string>; sku: string | null; price: number; salePrice: number | null; stock: number; lowStockThreshold: number; active: boolean; reserved: number }[];
};

/** Product create/edit form. Saves via a server action; prices are entered in pounds and stored in pence. */
export function ProductEditor({ initial, categories }: { initial: EditorInitial; categories: Cat[] }) {
  const [state, action] = useActionState(saveProduct, undefined);
  const [title, setTitle] = useState(initial.title);
  const [handle, setHandle] = useState(initial.handle);
  const [description, setDescription] = useState(initial.description);
  const [details, setDetails] = useState(initial.details.join("\n"));
  const [specs, setSpecs] = useState(initial.specs.length ? initial.specs : [{ label: "", value: "" }]);
  const [categoryId, setCategoryId] = useState(initial.categoryId ? String(initial.categoryId) : "");
  const [status, setStatus] = useState(initial.status);
  const [flags, setFlags] = useState({ featured: initial.featured, newArrival: initial.newArrival, bestSeller: initial.bestSeller });
  const [images, setImages] = useState<ImageRow[]>(initial.images.map((i) => ({ url: i.url, alt: i.alt, position: i.position ?? "" })));
  const [options, setOptions] = useState(initial.options.map((o) => ({ name: o.name, values: o.values.join(", ") })));
  const [variants, setVariants] = useState<VariantRow[]>(
    initial.variants.map((v) => ({ id: v.id, optionValues: v.optionValues, sku: v.sku ?? "", price: toPounds(v.price), salePrice: toPounds(v.salePrice), stock: String(v.stock), lowStockThreshold: String(v.lowStockThreshold), active: v.active, reserved: v.reserved })),
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);

  const parsedOptions = useMemo(() => options.map((o) => ({ name: o.name.trim(), values: [...new Set(o.values.split(",").map((v) => v.trim()).filter(Boolean))] })).filter((o) => o.name && o.values.length), [options]);
  const signature = (ov: Record<string, string>) => parsedOptions.map((o) => ov[o.name] ?? "").join("|");
  const variantsMatch = variants.length === Math.max(1, combos(parsedOptions).length) && variants.every((v) => parsedOptions.every((o) => o.values.includes(v.optionValues[o.name])));

  /** Rebuilds the variant list from the options, keeping prices/stock of combinations that still exist. */
  const regenerate = () => {
    const base = variants[0] ?? { price: "", salePrice: "", stock: "0", lowStockThreshold: "3" };
    const next = (parsedOptions.length ? combos(parsedOptions) : [{}]).map((ov) => {
      const found = variants.find((v) => signature(v.optionValues) === signature(ov) && Object.keys(v.optionValues).length === parsedOptions.length);
      return found ? { ...found, optionValues: ov } : { id: null, optionValues: ov, sku: "", price: base.price, salePrice: base.salePrice, stock: "0", lowStockThreshold: base.lowStockThreshold || "3", active: true, reserved: 0 };
    });
    setVariants(next);
  };
  const setVar = (i: number, patch: Partial<VariantRow>) => setVariants((vs) => vs.map((v, k) => (k === i ? { ...v, ...patch } : v)));
  const applyToAll = (field: "price" | "salePrice" | "lowStockThreshold") => setVariants((vs) => vs.map((v) => ({ ...v, [field]: vs[0][field] })));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setUploadError(null);
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads?scope=products", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (data.url) setImages((im) => [...im, { url: data.url!, alt: title, position: "" }]);
      else setUploadError(data.error ?? "Upload failed.");
    }
    setUploading(false);
  };
  const move = (i: number, d: -1 | 1) => setImages((im) => {
    const j = i + d;
    if (j < 0 || j >= im.length) return im;
    const c = [...im];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  });

  const payload = (): ProductPayload | string => {
    if (!variantsMatch) return "Variants don't match the options yet. Click “Regenerate variants”.";
    const vs = variants.map((v) => ({ id: v.id, optionValues: v.optionValues, sku: v.sku.trim() || null, price: toPence(v.price), salePrice: toPence(v.salePrice), stock: Number(v.stock), lowStockThreshold: Number(v.lowStockThreshold || 0), active: v.active }));
    for (const v of vs) {
      if (v.price === null || Number.isNaN(v.price)) return "Every variant needs a price.";
      if (v.salePrice !== null && (Number.isNaN(v.salePrice) || v.salePrice >= v.price)) return "A discounted price must be lower than the regular price.";
      if (!Number.isInteger(v.stock) || v.stock < 0) return "Stock must be a whole number, 0 or more.";
    }
    return {
      id: initial.id,
      title,
      handle,
      description,
      details: details.split("\n").map((d) => d.trim()).filter(Boolean),
      specs: specs.filter((s) => s.label.trim() && s.value.trim()),
      categoryId: Number(categoryId),
      status,
      ...flags,
      options: parsedOptions,
      images: images.map((im) => ({ url: im.url, alt: im.alt, position: im.position || null })),
      variants: vs as ProductPayload["variants"],
    };
  };

  return (
    <form
      action={(fd) => {
        const p = payload();
        if (typeof p === "string") {
          setClientError(p);
          return;
        }
        setClientError(null);
        fd.set("payload", JSON.stringify(p));
        return action(fd);
      }}
      className="grid gap-6 xl:grid-cols-3"
    >
      <div className="space-y-6 xl:col-span-2">
        <section className="adm-card space-y-4 p-5">
          <div>
            <label className="adm-label" htmlFor="title">Product name</label>
            <input id="title" className="adm-input" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} />
          </div>
          <div>
            <label className="adm-label" htmlFor="description">Description</label>
            <textarea id="description" className="adm-input min-h-[140px]" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} />
          </div>
          <div>
            <label className="adm-label" htmlFor="details">Key details <span className="font-normal text-neutral-500">(one per line, shown as bullet points)</span></label>
            <textarea id="details" className="adm-input" value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
        </section>

        <section className="adm-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold">Images</h2>
            <label className={`adm-btn adm-btn-secondary adm-btn-sm cursor-pointer ${uploading ? "pointer-events-none opacity-50" : ""}`}>
              {uploading ? "Uploading…" : "Upload images"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
          <p className="adm-hint">JPEG, PNG, WebP or AVIF up to 8 MB. The first image is the main one; use the arrows to reorder. Portrait 4:5 photographs look best.</p>
          {uploadError && <p className="mt-2 text-[13px] text-red-700">{uploadError}</p>}
          {images.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-adm-line px-4 py-8 text-center text-[13.5px] text-neutral-500">No images yet. The storefront will show a marked placeholder until you add one.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((im, i) => (
                <li key={im.url + i} className="rounded-lg border border-adm-line p-2">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.url.includes("images.unsplash.com") ? `${im.url}?w=300&q=60&auto=format` : im.url} alt={im.alt} className="h-full w-full object-cover" style={{ objectPosition: im.position || undefined }} />
                    {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-[#16130f] px-1.5 py-0.5 text-[10.5px] font-medium text-white">Main</span>}
                  </div>
                  <label className="sr-only" htmlFor={`alt-${i}`}>Alt text</label>
                  <input id={`alt-${i}`} className="adm-input mt-2 min-h-8 py-1 text-[12.5px]" placeholder="Describe the image" value={im.alt} onChange={(e) => setImages((all) => all.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} />
                  <div className="mt-2 flex items-center justify-between">
                    <span className="flex gap-1">
                      <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm px-2" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">←</button>
                      <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm px-2" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Move later">→</button>
                    </span>
                    <button type="button" className="text-[12.5px] text-red-700 hover:underline" onClick={() => setImages((all) => all.filter((_, k) => k !== i))}>Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card p-5">
          <h2 className="text-[14.5px] font-semibold">Options &amp; variants</h2>
          <p className="adm-hint">Add options such as colour, size, material or design. Leave empty for a product with a single version.</p>
          <div className="mt-4 space-y-3">
            {options.map((o, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
                <input className="adm-input" list="option-presets" placeholder="Option name" value={o.name} onChange={(e) => setOptions((all) => all.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} aria-label="Option name" />
                <input className="adm-input" placeholder="Values, separated by commas (e.g. Gold, Silver)" value={o.values} onChange={(e) => setOptions((all) => all.map((x, k) => (k === i ? { ...x, values: e.target.value } : x)))} aria-label="Option values" />
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setOptions((all) => all.filter((_, k) => k !== i))}>Remove</button>
              </div>
            ))}
            <datalist id="option-presets">{OPTION_PRESETS.map((p) => <option key={p} value={p} />)}</datalist>
            <div className="flex flex-wrap gap-2">
              {options.length < 4 && <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => setOptions((all) => [...all, { name: "", values: "" }])}>+ Add option</button>}
              <button type="button" className={`adm-btn adm-btn-sm ${variantsMatch ? "adm-btn-secondary" : "adm-btn-gold"}`} onClick={regenerate}>Regenerate variants</button>
              {!variantsMatch && <span className="self-center text-[12.5px] text-amber-800">Options changed: regenerate the variants to match.</span>}
            </div>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="adm-table min-w-[760px]">
              <thead>
                <tr>
                  <th>Variant</th>
                  <th>Price (£) <button type="button" className="ml-1 normal-case text-gold-deep underline" onClick={() => applyToAll("price")}>copy ↓</button></th>
                  <th>Discounted (£) <button type="button" className="ml-1 normal-case text-gold-deep underline" onClick={() => applyToAll("salePrice")}>copy ↓</button></th>
                  <th>SKU</th>
                  <th>Stock</th>
                  <th>Low at</th>
                  <th>On sale</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap font-medium">{parsedOptions.map((o) => v.optionValues[o.name]).filter(Boolean).join(" / ") || "Default"}</td>
                    <td><input className="adm-input w-24" inputMode="decimal" value={v.price} onChange={(e) => setVar(i, { price: e.target.value })} aria-label="Price" required /></td>
                    <td><input className="adm-input w-24" inputMode="decimal" value={v.salePrice} onChange={(e) => setVar(i, { salePrice: e.target.value })} aria-label="Discounted price" placeholder="—" /></td>
                    <td><input className="adm-input w-32" value={v.sku} onChange={(e) => setVar(i, { sku: e.target.value })} aria-label="SKU" maxLength={64} /></td>
                    <td>
                      <input className="adm-input w-20" inputMode="numeric" value={v.stock} onChange={(e) => setVar(i, { stock: e.target.value.replace(/\D/g, "") })} aria-label="Stock" />
                      {v.reserved > 0 && <span className="mt-1 block text-[11px] text-amber-800">{v.reserved} held in checkout</span>}
                    </td>
                    <td><input className="adm-input w-16" inputMode="numeric" value={v.lowStockThreshold} onChange={(e) => setVar(i, { lowStockThreshold: e.target.value.replace(/\D/g, "") })} aria-label="Low-stock threshold" /></td>
                    <td><input type="checkbox" className="h-4 w-4 accent-[#16130f]" checked={v.active} onChange={(e) => setVar(i, { active: e.target.checked })} aria-label="Available for sale" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="adm-hint mt-2">Stock changes made here are recorded in the stock history. For deliveries and corrections, the Inventory page lets you add a note.</p>
        </section>

        <section className="adm-card p-5">
          <h2 className="text-[14.5px] font-semibold">Specifications</h2>
          <p className="adm-hint">Shown on the product page, e.g. Material: 18k gold plated · Length: 45 cm · Movement: Quartz.</p>
          <div className="mt-3 space-y-2">
            {specs.map((s, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[200px_1fr_auto]">
                <input className="adm-input" placeholder="Label" value={s.label} onChange={(e) => setSpecs((all) => all.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} aria-label="Specification label" />
                <input className="adm-input" placeholder="Value" value={s.value} onChange={(e) => setSpecs((all) => all.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} aria-label="Specification value" />
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setSpecs((all) => all.filter((_, k) => k !== i))}>Remove</button>
              </div>
            ))}
            <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => setSpecs((all) => [...all, { label: "", value: "" }])}>+ Add specification</button>
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="adm-card space-y-4 p-5 xl:sticky xl:top-24">
          <FormMessage state={clientError ? { error: clientError } : state} />
          <div>
            <label className="adm-label" htmlFor="status">Status</label>
            <select id="status" className="adm-input" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="published">Published: visible and purchasable</option>
              <option value="draft">Draft: hidden from the store</option>
              <option value="archived">Archived: hidden, kept for records</option>
            </select>
          </div>
          <div>
            <label className="adm-label" htmlFor="category">Category</label>
            <select id="category" className="adm-input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              <option value="">Choose a category</option>
              {categories.map((d) => (
                <optgroup key={d.id} label={d.name}>
                  {d.children.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="adm-hint"><Link href="/admin/products/categories" className="underline">Manage categories</Link></p>
          </div>
          <fieldset className="space-y-2">
            <legend className="adm-label">Merchandising</legend>
            {(
              [
                ["featured", "Featured product"],
                ["newArrival", "New arrival (shown in New in)"],
                ["bestSeller", "Best seller (shown in Best sellers)"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-[13.5px]">
                <input type="checkbox" className="h-4 w-4 accent-[#16130f]" checked={flags[k]} onChange={(e) => setFlags((f) => ({ ...f, [k]: e.target.checked }))} />
                {label}
              </label>
            ))}
          </fieldset>
          <div>
            <label className="adm-label" htmlFor="handle">URL handle</label>
            <input id="handle" className="adm-input" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="Generated from the name" />
            <p className="adm-hint">/products/{handle || "…"}</p>
          </div>
          <SubmitButton className="adm-btn adm-btn-primary w-full">{initial.id ? "Save changes" : "Create product"}</SubmitButton>
        </section>
      </aside>
    </form>
  );
}
