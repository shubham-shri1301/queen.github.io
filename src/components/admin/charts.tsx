'use client';
import { useId, useState } from 'react';
import { formatPrice } from '@/lib/utils';

const GOLD = '#A98543';
const INK = '#1C1B19';

type Day = { day: string; revenue: number; orders: number };
const short = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** 14-day revenue area chart with hover/focus readout and a table fallback for screen readers. */
export function RevenueChart({ data }: { data: Day[] }) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 220, P = { l: 48, r: 12, t: 12, b: 28 };
  const max = Math.max(1, ...data.map((d) => d.revenue));
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.revenue).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`;
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const h = hover != null ? data[hover] : null;
  return (
    <div>
      <div className="mb-2 flex h-5 items-baseline justify-between text-xs text-ink-500">
        <span>Revenue, last 14 days</span>
        <span className="font-medium text-ink">{h ? `${short(h.day)} · ${formatPrice(h.revenue)} · ${h.orders} order${h.orders === 1 ? '' : 's'}` : ''}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue over the last 14 days" onMouseLeave={() => setHover(null)}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity=".28" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t) => (
          <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke={INK} strokeOpacity=".08" /><text x={P.l - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#8C877C">{t >= 1000 ? `${Math.round(t / 1000)}k` : Math.round(t)}</text></g>
        ))}
        <path d={area} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={GOLD} strokeWidth="2" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={d.day}>
            <rect x={x(i) - 14} y={P.t} width="28" height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${short(d.day)}: ${formatPrice(d.revenue)}`} />
            <circle cx={x(i)} cy={y(d.revenue)} r={hover === i ? 5 : 3} fill="#fff" stroke={GOLD} strokeWidth="2" />
            {(i % 2 === 0 || i === data.length - 1) && <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#8C877C">{short(d.day)}</text>}
          </g>
        ))}
      </svg>
      <table className="sr-only"><caption>Daily revenue</caption><tbody>{data.map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.revenue}</td><td>{d.orders}</td></tr>)}</tbody></table>
    </div>
  );
}

export function OrdersBars({ data }: { data: Day[] }) {
  const W = 640, H = 120, bw = (W - 24) / data.length;
  const max = Math.max(1, ...data.map((d) => d.orders));
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label="Orders per day, last 14 days">
      {data.map((d, i) => {
        const bh = (d.orders / max) * (H - 14);
        return (
          <g key={d.day}>
            <title>{`${short(d.day)}: ${d.orders} orders`}</title>
            <rect x={12 + i * bw + bw * 0.2} y={H - bh} width={bw * 0.6} height={Math.max(bh, 1)} rx="2" fill={INK} fillOpacity={d.orders ? 0.85 : 0.12} />
            {d.orders > 0 && <text x={12 + i * bw + bw / 2} y={H - bh - 4} textAnchor="middle" fontSize="10" fill={INK}>{d.orders}</text>}
            {i % 2 === 0 && <text x={12 + i * bw + bw / 2} y={H + 13} textAnchor="middle" fontSize="10" fill="#8C877C">{short(d.day)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

const STATUS_COLORS: Record<string, string> = { pending: '#D9A441', confirmed: '#5B8DB8', packed: '#C2A26A', shipped: '#3C6E91', delivered: '#3E7A57', cancelled: '#A63D2F', refunded: '#8C877C' };

export function StatusDonut({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).filter(([, v]) => v > 0);
  const total = entries.reduce((n, [, v]) => n + v, 0);
  const R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  if (!total) return <p className="py-8 text-center text-sm text-ink-400">No orders yet</p>;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label="Orders by status">
        {entries.map(([k, v]) => {
          const len = (v / total) * C; const el = <circle key={k} cx="70" cy="70" r={R} fill="none" stroke={STATUS_COLORS[k] ?? '#999'} strokeWidth="16" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc}><title>{`${k}: ${v}`}</title></circle>;
          acc += len; return el;
        })}
        <text transform="rotate(90 70 70)" x="70" y="76" textAnchor="middle" fontSize="22" fill={INK} fontFamily="serif">{total}</text>
      </svg>
      <ul className="space-y-1.5 text-sm">
        {entries.map(([k, v]) => <li key={k} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[k] ?? '#999' }} /><span className="capitalize text-ink-700">{k}</span><span className="text-ink-400">{v}</span></li>)}
      </ul>
    </div>
  );
}
