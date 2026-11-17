'use client';
import { Minus, Plus } from 'lucide-react';

export function QtyStepper({ value, max = 99, onChange, small = false }: { value: number; max?: number; onChange: (n: number) => void; small?: boolean }) {
  const h = small ? 'h-9 w-9' : 'h-[46px] w-11';
  return (
    <div className="inline-flex items-center border border-gold/50 bg-white" role="group" aria-label="Quantity">
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} className={`${h} flex items-center justify-center text-ink disabled:opacity-30`}><Minus size={14} /></button>
      <span className={`${small ? 'w-7 text-sm' : 'w-9'} text-center tabular-nums`} aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className={`${h} flex items-center justify-center text-ink disabled:opacity-30`}><Plus size={14} /></button>
    </div>
  );
}
