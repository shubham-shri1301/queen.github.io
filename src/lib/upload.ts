'use client';
import { createClient } from '@/lib/supabase/client';
import type { MediaItem } from '@/lib/types';

const MAX_DIM = 2200;

export const isVideoFile = (f: File) => f.type.startsWith('video/');

/** Resize proportionally (max 2200px) and re-encode to WebP in the browser. No crop is applied. SVG / GIF / video pass through untouched. */
export async function compressImage(file: File): Promise<{ blob: Blob; width: number | null; height: number | null; ext: string }> {
  const ext0 = (file.name.split('.').pop() || 'bin').toLowerCase();
  if (file.type.startsWith('video/') || file.type === 'image/svg+xml' || file.type === 'image/gif' || !file.type.startsWith('image/')) {
    return { blob: file, width: null, height: null, ext: ext0 };
  }
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIM / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.drawImage(bmp, 0, 0, w, h);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.85));
    if (!blob || blob.size >= file.size && scale === 1) return { blob: file, width: bmp.width, height: bmp.height, ext: ext0 };
    return { blob, width: w, height: h, ext: 'webp' };
  } catch {
    return { blob: file, width: null, height: null, ext: ext0 };
  }
}

const safeName = (n: string) => n.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';

/** Compress → upload to storage bucket "media" → record in the media table. */
export async function uploadMedia(file: File, folder = 'general'): Promise<MediaItem> {
  const sb = createClient();
  const { blob, width, height, ext } = await compressImage(file);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeName(file.name)}.${ext}`;
  const contentType = blob.type || file.type || 'application/octet-stream';
  const { error: upErr } = await sb.storage.from('media').upload(path, blob, { contentType, cacheControl: '31536000', upsert: false });
  if (upErr) throw new Error(upErr.message);
  const { data: pub } = sb.storage.from('media').getPublicUrl(path);
  const { data: { user } } = await sb.auth.getUser();
  const { data, error } = await sb.from('media').insert({
    url: pub.publicUrl, path, name: file.name, folder, media_type: isVideoFile(file) ? 'video' : 'image',
    size_bytes: blob.size, width, height, created_by: user?.id ?? null,
  }).select('*').single();
  if (error) { await sb.storage.from('media').remove([path]); throw new Error(error.message); }
  return data as MediaItem;
}

export async function deleteMedia(item: Pick<MediaItem, 'id' | 'path'>) {
  const sb = createClient();
  await sb.storage.from('media').remove([item.path]);
  const { error } = await sb.from('media').delete().eq('id', item.id);
  if (error) throw new Error(error.message);
}

export const formatBytes = (n: number | null | undefined) => {
  if (!n) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
};
