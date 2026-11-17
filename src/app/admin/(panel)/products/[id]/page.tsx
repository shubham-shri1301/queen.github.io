'use client';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { AdminEmpty, AdminError, TableSkeleton } from '@/components/admin/ui';
import { CONTENT, RoleGuard } from '@/components/admin/RoleGuard';
import { ProductForm } from '@/components/admin/ProductForm';
import { useLoad } from '@/components/admin/hooks';
import type { Product } from '@/lib/types';

export default function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useLoad(async () => {
    const { data, error } = await createClient().from('products').select('*, product_media(*)').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data as Product | null;
  }, [id]);
  return (
    <RoleGuard allow={CONTENT}>
      {loading ? <TableSkeleton rows={8} cols={2} /> : error ? <AdminError message={error} onRetry={reload} /> : !data ? <AdminEmpty title="Product not found" /> : <ProductForm product={data} />}
    </RoleGuard>
  );
}
