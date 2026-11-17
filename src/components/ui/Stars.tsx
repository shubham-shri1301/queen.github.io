import { Star } from 'lucide-react';

export function Stars({ value, count, size = 14, showValue = false }: { value: number; count?: number; size?: number; showValue?: boolean }) {
  const v = Math.max(0, Math.min(5, value));
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Rated ${v.toFixed(1)} out of 5`}>
      <span className="inline-flex">
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.max(0, Math.min(1, v - i));
          return (
            <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
              <Star size={size} className="absolute inset-0 text-gold/40" strokeWidth={1.5} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star size={size} className="fill-gold text-gold" strokeWidth={1.5} />
              </span>
            </span>
          );
        })}
      </span>
      {showValue && <span className="text-xs text-ink-500">{v.toFixed(1)}</span>}
      {count != null && <span className="text-xs text-ink-400">({count})</span>}
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)} className="p-1">
          <Star size={26} strokeWidth={1.5} className={n <= value ? 'fill-gold text-gold' : 'text-gold/40'} />
        </button>
      ))}
    </div>
  );
}
