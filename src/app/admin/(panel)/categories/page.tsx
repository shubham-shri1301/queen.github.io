'use client';
import { TaxonomyManager } from '@/components/admin/TaxonomyManager';

export default function Page() {
  return <TaxonomyManager table="categories" title="Categories" singular="Category" subtitle="Drag to reorder — this order is used in the navigation and homepage." />;
}
