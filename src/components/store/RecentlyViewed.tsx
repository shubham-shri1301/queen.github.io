'use client';
import { useEffect, useState } from 'react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ProductCardData } from '@/lib/types';
import { Carousel } from './Carousel';
import { ProductCard } from './ProductCard';

const KEY = 'queen.recent.v1';

export function RecentlyViewed({ current }: { current: ProductCardData }) {
  const [items, setItems] = useState<ProductCardData[]>([]);
  useEffect(() => {
    try {
      const all: ProductCardData[] = JSON.parse(localStorage.getItem(KEY) || '[]');
      setItems(all.filter((p) => p.id !== current.id).slice(0, 8));
      const next = [current, ...all.filter((p) => p.id !== current.id)].slice(0, 12);
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch { /* storage unavailable */ }
  }, [current]);
  if (!items.length) return null;
  return (
    <section className="container-x mt-20" aria-label="Recently viewed">
      <SectionHeading title="Recently viewed" />
      <Carousel label="Recently viewed">
        {items.map((p) => <div key={p.id} className="w-[48vw] shrink-0 snap-start sm:w-[30vw] lg:w-[18.6%]"><ProductCard p={p} sizes="(min-width:1024px) 19vw, 48vw" /></div>)}
      </Carousel>
    </section>
  );
}
