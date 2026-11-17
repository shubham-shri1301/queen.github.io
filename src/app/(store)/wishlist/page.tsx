import type { Metadata } from 'next';
import { WishlistView } from '@/components/store/WishlistView';
import { SectionHeading } from '@/components/ui/SectionHeading';

export const metadata: Metadata = { title: 'Wishlist', robots: { index: false } };

export default function WishlistPage() {
  return <div className="container-x py-14 md:py-20"><SectionHeading title="Your wishlist" subtitle="Pieces you’ve saved for later." /><WishlistView /></div>;
}
