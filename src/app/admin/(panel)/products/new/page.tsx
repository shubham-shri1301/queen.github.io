'use client';
import { CONTENT, RoleGuard } from '@/components/admin/RoleGuard';
import { ProductForm } from '@/components/admin/ProductForm';

export default function NewProduct() { return <RoleGuard allow={CONTENT}><ProductForm /></RoleGuard>; }
