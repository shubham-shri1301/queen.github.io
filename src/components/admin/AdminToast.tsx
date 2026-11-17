'use client';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

type T = { id: number; msg: string; tone: 'success' | 'error' };
const Ctx = createContext<((msg: string, tone?: 'success' | 'error') => void) | null>(null);

export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([]);
  const n = useRef(0);
  const push = useCallback((msg: string, tone: 'success' | 'error' = 'success') => {
    const id = ++n.current;
    setList((l) => [...l.slice(-3), { id, msg, tone }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), tone === 'error' ? 6000 : 3000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[120] flex max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} role="status" className={`pointer-events-auto flex items-start gap-2 rounded-md border bg-white px-4 py-3 text-sm shadow-lift animate-fade-up ${t.tone === 'error' ? 'border-danger/40 text-danger' : 'border-ink/10 text-ink'}`}>
            {t.tone === 'error' ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" />}
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => { const c = useContext(Ctx); if (!c) throw new Error('AdminToastProvider missing'); return c; };
