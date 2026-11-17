'use client';
import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { errMsg, slugify } from '@/lib/utils';
import { AdminEmpty, AdminError, AdminModal, ConfirmDialog, Field, ImgThumb, PageHeader, Spinner, Switch, TableSkeleton, useReorder } from './ui';
import { ImageField } from './ImageField';
import { RoleGuard, CONTENT } from './RoleGuard';
import { publishChanges, useLoad } from './hooks';
import { useToast } from './AdminToast';

type Item = { id: string; name: string; slug: string; description: string | null; image_url: string | null; sort_order: number; is_active: boolean;
  seo_title: string | null; seo_description: string | null; seo_keywords: string | null; cta_label?: string; show_in_styles?: boolean };

export function TaxonomyManager({ table, title, singular, subtitle }: { table: 'categories' | 'collections'; title: string; singular: string; subtitle: string }) {
  return <RoleGuard allow={CONTENT}><Inner table={table} title={title} singular={singular} subtitle={subtitle} /></RoleGuard>;
}

function Inner({ table, title, singular, subtitle }: { table: 'categories' | 'collections'; title: string; singular: string; subtitle: string }) {
  const sb = createClient();
  const toast = useToast();
  const isCol = table === 'collections';
  const { data, setData, loading, error, reload } = useLoad(async () => {
    const { data, error } = await sb.from(table).select('*').order('sort_order');
    if (error) throw new Error(error.message);
    return data as Item[];
  }, [table]);
  const items = data ?? [];
  const [edit, setEdit] = useState<Partial<Item> | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<Item | null>(null);

  async function persistOrder(next: Item[]) {
    const prev = data; setData(next.map((x, i) => ({ ...x, sort_order: i + 1 })));
    const results = await Promise.all(next.map((x, i) => sb.from(table).update({ sort_order: i + 1 }).eq('id', x.id)));
    const bad = results.find((r) => r.error);
    if (bad?.error) { toast(bad.error.message, 'error'); setData(prev); return; }
    await publishChanges(); toast('Order saved');
  }
  const reorder = useReorder(items, persistOrder);

  async function toggle(it: Item, v: boolean) {
    const { error } = await sb.from(table).update({ is_active: v }).eq('id', it.id);
    if (error) return toast(error.message, 'error');
    setData(items.map((x) => (x.id === it.id ? { ...x, is_active: v } : x))); await publishChanges(); toast(v ? 'Enabled' : 'Disabled');
  }

  function openNew() { setSlugTouched(false); setErr({}); setEdit({ name: '', slug: '', description: '', image_url: '', is_active: true, cta_label: 'Shop now', show_in_styles: true, seo_title: '', seo_description: '', seo_keywords: '' }); }
  function openEdit(it: Item) { setSlugTouched(true); setErr({}); setEdit({ ...it }); }

  async function save() {
    if (!edit) return;
    const e: Record<string, string> = {};
    if (!edit.name?.trim()) e.name = 'Name is required';
    if (!edit.slug?.trim()) e.slug = 'Slug is required';
    setErr(e); if (Object.keys(e).length) return;
    setSaving(true);
    const payload: Record<string, unknown> = {
      name: edit.name!.trim(), slug: edit.slug!.trim(), description: edit.description?.trim() || null, image_url: edit.image_url || null, is_active: edit.is_active ?? true,
      seo_title: edit.seo_title?.trim() || null, seo_description: edit.seo_description?.trim() || null, seo_keywords: edit.seo_keywords?.trim() || null,
    };
    if (isCol) { payload.cta_label = edit.cta_label?.trim() || 'Explore'; payload.show_in_styles = edit.show_in_styles ?? true; }
    try {
      const res = edit.id ? await sb.from(table).update(payload).eq('id', edit.id)
        : await sb.from(table).insert({ ...payload, sort_order: (items.at(-1)?.sort_order ?? 0) + 1 });
      if (res.error) throw res.error;
      await publishChanges(); toast(`${singular} saved`); setEdit(null); reload();
    } catch (x) {
      const m = errMsg(x);
      if (/duplicate|unique/i.test(m)) setErr({ slug: 'This slug is already used' }); else toast(m, 'error');
    } finally { setSaving(false); }
  }

  async function remove() {
    if (!del) return;
    const { error } = await sb.from(table).delete().eq('id', del.id);
    if (error) { toast(error.message, 'error'); return; }
    await publishChanges(); toast(`${singular} deleted`); setDel(null); reload();
  }

  const set = (k: keyof Item, v: unknown) => setEdit((c) => ({ ...c, [k]: v }));

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} actions={<button className="a-btn-primary" onClick={openNew}><Plus size={15} />Add {singular.toLowerCase()}</button>} />
      {loading && !data ? <TableSkeleton rows={6} cols={3} /> : error ? <AdminError message={error} onRetry={reload} /> : items.length === 0 ? (
        <AdminEmpty title={`No ${title.toLowerCase()} yet`} action={<button className="a-btn-primary" onClick={openNew}><Plus size={15} />Add {singular.toLowerCase()}</button>} />
      ) : (
        <ul className="a-card divide-y divide-ink/5">
          {items.map((it, i) => (
            <li key={it.id} {...reorder.props(i)} className={`flex items-center gap-3 p-3 ${reorder.dragging === i ? 'opacity-40' : ''}`}>
              <GripVertical size={18} className="hidden shrink-0 cursor-grab text-ink-300 sm:block" aria-hidden />
              <ImgThumb src={it.image_url} className="h-14 w-14 shrink-0 rounded" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{it.name}</p>
                <p className="truncate text-xs text-ink-400">/{it.slug}{isCol && it.show_in_styles ? ' · shown in “Shop by style”' : ''}</p>
              </div>
              <div className="hidden items-center gap-1 sm:flex">
                <button className="a-btn !px-2" disabled={i === 0} onClick={() => reorder.move(i, i - 1)} aria-label={`Move ${it.name} up`}><ArrowUp size={15} /></button>
                <button className="a-btn !px-2" disabled={i === items.length - 1} onClick={() => reorder.move(i, i + 1)} aria-label={`Move ${it.name} down`}><ArrowDown size={15} /></button>
              </div>
              <div className="flex flex-col gap-1 sm:hidden">
                <button className="rounded border border-ink/15 p-1 disabled:opacity-30" disabled={i === 0} onClick={() => reorder.move(i, i - 1)} aria-label={`Move ${it.name} up`}><ArrowUp size={14} /></button>
                <button className="rounded border border-ink/15 p-1 disabled:opacity-30" disabled={i === items.length - 1} onClick={() => reorder.move(i, i + 1)} aria-label={`Move ${it.name} down`}><ArrowDown size={14} /></button>
              </div>
              <Switch checked={it.is_active} onChange={(v) => toggle(it, v)} label={`${it.name} enabled`} />
              <button className="a-btn !px-2" onClick={() => openEdit(it)} aria-label={`Edit ${it.name}`}><Pencil size={15} /></button>
              <button className="a-btn-danger !px-2" onClick={() => setDel(it)} aria-label={`Delete ${it.name}`}><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
      )}

      <AdminModal open={!!edit} onClose={() => !saving && setEdit(null)} title={edit?.id ? `Edit ${singular.toLowerCase()}` : `New ${singular.toLowerCase()}`}>
        {edit && (
          <form className="space-y-4 p-5" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
            <Field label="Name *" error={err.name}><input className="a-input" value={edit.name ?? ''} onChange={(e) => { set('name', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)); }} /></Field>
            <Field label="Slug *" error={err.slug} hint={`/${isCol ? 'collections' : 'category'}/${edit.slug || '…'}`}><input className="a-input" value={edit.slug ?? ''} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} /></Field>
            <Field label="Description"><textarea className="a-input min-h-[70px]" value={edit.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Field>
            <ImageField label="Image" value={edit.image_url} onChange={(u) => set('image_url', u)} folder={table} aspect="aspect-square" />
            {isCol && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Button label"><input className="a-input" value={edit.cta_label ?? ''} onChange={(e) => set('cta_label', e.target.value)} /></Field>
                <div className="flex items-center justify-between gap-3 self-end rounded-md border border-ink/10 px-3 py-2 text-sm"><span>Show in “Shop by style”</span><Switch checked={edit.show_in_styles ?? true} onChange={(v) => set('show_in_styles', v)} label="Show in shop by style" /></div>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 rounded-md border border-ink/10 px-3 py-2 text-sm"><span>Enabled (visible in store)</span><Switch checked={edit.is_active ?? true} onChange={(v) => set('is_active', v)} label="Enabled" /></div>
            <details className="rounded-md border border-ink/10 p-3"><summary className="cursor-pointer text-sm font-medium">SEO</summary>
              <div className="mt-3 space-y-3">
                <Field label="SEO title"><input className="a-input" value={edit.seo_title ?? ''} onChange={(e) => set('seo_title', e.target.value)} /></Field>
                <Field label="SEO description"><textarea className="a-input" value={edit.seo_description ?? ''} onChange={(e) => set('seo_description', e.target.value)} /></Field>
                <Field label="SEO keywords"><input className="a-input" value={edit.seo_keywords ?? ''} onChange={(e) => set('seo_keywords', e.target.value)} /></Field>
              </div></details>
            <div className="flex justify-end gap-2"><button type="button" className="a-btn" onClick={() => setEdit(null)} disabled={saving}>Cancel</button><button className="a-btn-primary" disabled={saving}>{saving && <Spinner />}Save</button></div>
          </form>
        )}
      </AdminModal>
      <ConfirmDialog open={!!del} title={`Delete ${singular.toLowerCase()}?`} text={<>“{del?.name}” will be removed. Products in it stay in the catalogue, just without a {singular.toLowerCase()}.</>} onConfirm={remove} onClose={() => setDel(null)} />
    </>
  );
}
