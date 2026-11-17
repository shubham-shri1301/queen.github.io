import { AccountNav } from '@/components/store/AccountNav';

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-x py-10 md:py-16">
      <h1 className="mb-8 font-serif text-3xl uppercase tracking-[0.14em] text-ink md:text-4xl">My account</h1>
      <div className="lg:grid lg:grid-cols-[200px_1fr] lg:gap-12"><AccountNav /><div className="pt-8 lg:pt-0">{children}</div></div>
    </div>
  );
}
