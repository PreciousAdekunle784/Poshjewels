"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteCategory, saveCategory } from "@/lib/server/actions/categories";
import { FormMessage, SubmitButton, ActionForm } from "@/components/admin/form-bits";
import { ImageField } from "@/components/admin/image-field";

type Cat = { id: number; name: string; handle: string; tagline: string; description: string; imageUrl: string | null; imageAlt: string; sortOrder: number; active: boolean; parentId: number | null };

export function CategoryForm({ cat, parentId, canDelete }: { cat?: Cat; parentId?: number; canDelete?: boolean }) {
  const [state, action] = useActionState(saveCategory, undefined);
  const [pending, start] = useTransition();
  const router = useRouter();
  const isDept = cat ? cat.parentId === null : false;
  return (
    <ActionForm action={action} state={state} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      {cat && <input type="hidden" name="id" value={cat.id} />}
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      <label><span className="adm-label">Name</span><input name="name" defaultValue={cat?.name} required className="adm-input" /></label>
      <label><span className="adm-label">URL handle</span><input name="handle" defaultValue={cat?.handle} className="adm-input" placeholder="Generated from the name" /></label>
      {isDept && <label className="sm:col-span-2"><span className="adm-label">Tagline</span><input name="tagline" defaultValue={cat?.tagline} className="adm-input" /></label>}
      <label className="sm:col-span-2"><span className="adm-label">Description</span><textarea name="description" defaultValue={cat?.description} className="adm-input min-h-[70px]" /></label>
      <div className="sm:col-span-2"><ImageField name="imageUrl" defaultValue={cat?.imageUrl} scope="products" /></div>
      <label><span className="adm-label">Image description (alt text)</span><input name="imageAlt" defaultValue={cat?.imageAlt} className="adm-input" /></label>
      <label><span className="adm-label">Order</span><input name="sortOrder" type="number" min={0} defaultValue={cat?.sortOrder ?? 0} className="adm-input" /></label>
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="active" defaultChecked={cat?.active ?? true} className="h-4 w-4 accent-[#16130f]" /> Visible on the website</label>
      <div className="flex justify-end gap-2 sm:col-span-2">
        {cat && !isDept && canDelete && (
          <button type="button" className="adm-btn adm-btn-danger" disabled={pending} onClick={() => window.confirm(`Delete “${cat.name}”?`) && start(async () => { const r = await deleteCategory(cat.id); if (r?.error) window.alert(r.error); router.refresh(); })}>Delete</button>
        )}
        <SubmitButton>{cat ? "Save" : "Add category"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
