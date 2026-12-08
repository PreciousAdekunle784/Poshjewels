"use client";

import { useActionState, useState } from "react";
import { saveContent } from "@/lib/server/actions/content";
import { FormMessage, SubmitButton, ActionForm } from "@/components/admin/form-bits";
import { ImageField } from "@/components/admin/image-field";
import type { Field } from "@/lib/server/content";

function FaqEditor({ name, initial }: { name: string; initial: string }) {
  const [items, setItems] = useState<{ q: string; a: string }[]>(() => {
    try {
      return JSON.parse(initial || "[]");
    } catch {
      return [];
    }
  });
  const set = (i: number, patch: Partial<{ q: string; a: string }>) => setItems((all) => all.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      {items.map((it, i) => (
        <div key={i} className="rounded-lg border border-adm-line p-3">
          <input className="adm-input font-medium" value={it.q} onChange={(e) => set(i, { q: e.target.value })} placeholder="Question" aria-label={`Question ${i + 1}`} />
          <textarea className="adm-input mt-2" value={it.a} onChange={(e) => set(i, { a: e.target.value })} placeholder="Answer" aria-label={`Answer ${i + 1}`} />
          <div className="mt-2 flex gap-2">
            <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" disabled={i === 0} onClick={() => setItems((all) => { const c = [...all]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; })}>Move up</button>
            <button type="button" className="adm-btn adm-btn-sm text-red-700" onClick={() => setItems((all) => all.filter((_, k) => k !== i))}>Remove</button>
          </div>
        </div>
      ))}
      <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => setItems((all) => [...all, { q: "", a: "" }])}>+ Add question</button>
    </div>
  );
}

export function SectionForm({ sectionKey, fields, values, hasDraft }: { sectionKey: string; fields: Field[]; values: Record<string, string>; hasDraft: boolean }) {
  const [state, action] = useActionState(saveContent, undefined);
  return (
    <ActionForm action={action} state={state} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <input type="hidden" name="key" value={sectionKey} />
      {fields.map((f) => {
        const wide = f.type === "textarea" || f.type === "lines" || f.type === "faq" || f.type === "image";
        return (
          <div key={f.name} className={wide ? "sm:col-span-2" : ""}>
            {f.type === "image" ? (
              <ImageField name={f.name} defaultValue={values[f.name]} label={f.label} />
            ) : f.type === "faq" ? (
              <FaqEditor name={f.name} initial={values[f.name] ?? "[]"} />
            ) : (
              <label className="block">
                <span className="adm-label">{f.label}</span>
                {f.type === "textarea" || f.type === "lines" ? (
                  <textarea name={f.name} defaultValue={values[f.name]} className="adm-input" rows={f.type === "lines" ? 4 : 4} />
                ) : (
                  <input name={f.name} defaultValue={values[f.name]} className="adm-input" />
                )}
                {f.hint && <span className="adm-hint block">{f.hint}</span>}
              </label>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
        {hasDraft && <SubmitButton name="intent" value="discard" className="adm-btn adm-btn-sm text-neutral-600">Discard draft</SubmitButton>}
        <SubmitButton name="intent" value="draft" className="adm-btn adm-btn-secondary">Save draft</SubmitButton>
        <SubmitButton name="intent" value="publish" className="adm-btn adm-btn-gold" pending="Publishing…">Publish</SubmitButton>
      </div>
    </ActionForm>
  );
}
