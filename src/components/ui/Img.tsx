'use client';
import Image from 'next/image';
import { useState } from 'react';
import { FALLBACK_IMG, cn } from '@/lib/utils';

/** Responsive, lazy-loaded image that fills its (relatively positioned) parent. Falls back to a placeholder on error. */
export function Img({ src, alt, className, sizes = '(min-width:1024px) 25vw, 50vw', priority = false, quality = 80 }: {
  src: string | null | undefined; alt: string; className?: string; sizes?: string; priority?: boolean; quality?: number;
}) {
  const [failed, setFailed] = useState(false);
  const url = failed || !src ? FALLBACK_IMG : src;
  return (
    <Image
      src={url} alt={alt} fill sizes={sizes} priority={priority} quality={quality}
      unoptimized={url.endsWith('.svg')}
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
