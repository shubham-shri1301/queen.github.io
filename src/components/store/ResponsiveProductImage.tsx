'use client';

import Image from 'next/image';
import { useState } from 'react';
import { FALLBACK_IMG } from '@/lib/utils';

export function ResponsiveProductImage({ src, alt, sizes = '(min-width:1024px) 25vw, 50vw', priority = false, quality = 80 }: {
  src: string | null | undefined;
  alt: string;
  sizes?: string;
  priority?: boolean;
  quality?: number;
}) {
  const [failed, setFailed] = useState(false);
  const [dimensions, setDimensions] = useState<{ src: string; ratio: number } | null>(null);
  const imageSrc = failed || !src ? FALLBACK_IMG : src;
  const ratio = dimensions?.src === imageSrc ? dimensions.ratio : null;
  const nearSquare = ratio !== null && ratio >= 0.9 && ratio <= 1.1;
  const showBackdrop = !nearSquare;

  return (
    <span className="absolute inset-0 isolate overflow-hidden bg-ivory-100">
      <Image
        src={imageSrc}
        alt=""
        aria-hidden="true"
        fill
        sizes={sizes}
        quality={quality}
        unoptimized={imageSrc.endsWith('.svg')}
        className="scale-110 blur-2xl"
        style={{ objectFit: 'cover', opacity: showBackdrop ? 0.68 : 0, transition: 'opacity 180ms ease' }}
      />
      <Image
        src={imageSrc}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        quality={quality}
        unoptimized={imageSrc.endsWith('.svg')}
        onLoad={(event) => {
          const image = event.currentTarget;
          if (image.naturalWidth && image.naturalHeight) {
            setDimensions({ src: imageSrc, ratio: image.naturalWidth / image.naturalHeight });
          }
        }}
        onError={() => { if (!failed) { setFailed(true); setDimensions(null); } }}
        style={{ objectFit: nearSquare ? 'cover' : 'contain' }}
      />
    </span>
  );
}
