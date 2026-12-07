'use client';

import { useId } from 'react';
import { DONUT_SHADES } from '@/lib/command/palette';
import {
  Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
} from 'recharts';

const AXIS = { fill: '#5d7476', fontSize: 11 };

function Chip({ label, value }: { label?: string; value: string }) {
  return (
    <div className="rounded-full px-3 py-1 text-[12px] font-medium shadow-lg" style={{ background: '#daffff', color: '#031c1d' }}>
      {value}
      {label && <span className="ml-1.5 font-normal opacity-60">{label}</span>}
    </div>
  );
}

/** Pill-shaped vertical highlight behind the hovered point (reference: Active Users). */
function PillCursor(props: any) {
  const { points, height, top } = props;
  if (!points?.length) return null;
  const x = points[0].x;
  return <rect x={x - 12} y={top} width={24} height={height} rx={12} fill="rgba(218,255,255,0.07)" stroke="rgba(218,255,255,0.12)" />;
}

/** Serializable number format (server components can't pass functions). */
export type Fmt = { kind: 'money'; currency?: string } | { kind: 'unit'; unit: string } | { kind: 'plain' };

function makeFormat(f: Fmt = { kind: 'plain' }) {
  if (f.kind === 'money') {
    const cur = f.currency || 'CAD';
    return (v: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: cur, minimumFractionDigits: 0, notation: Math.abs(v) >= 10000 ? 'compact' : 'standard', maximumFractionDigits: Math.abs(v) >= 10000 ? 1 : 0 }).format(v);
  }
  if (f.kind === 'unit') return (v: number) => `${v} ${f.unit}`;
  return (v: number) => String(v);
}

export function GlowArea({
  data, dataKey = 'value', xKey = 'label', height = 220, fmt, yTicks = true,
}: {
  data: Record<string, any>[]; dataKey?: string; xKey?: string; height?: number; fmt?: Fmt; yTicks?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const format = makeFormat(fmt);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 28, right: 6, left: yTicks ? -8 : -40, bottom: 0 }}>
          <defs>
            <linearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#01dcd8" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#01dcd8" stopOpacity={0} />
            </linearGradient>
            <filter id={`g${id}`} x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(218,255,255,0.05)" />
          <XAxis dataKey={xKey} tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={18} />
          <YAxis tick={yTicks ? AXIS : false} axisLine={false} tickLine={false} tickFormatter={fmt?.kind === 'unit' ? undefined : format} width={48} />
          <Tooltip
            cursor={<PillCursor />}
            content={({ active, payload }) =>
              active && payload?.length ? <Chip value={format(Number(payload[0].value))} label={String(payload[0].payload[xKey])} /> : null
            }
          />
          <Area
            type="monotone" dataKey={dataKey} stroke="#01dcd8" strokeWidth={2} fill={`url(#f${id})`}
            filter={`url(#g${id})`} activeDot={{ r: 5, fill: '#daffff', stroke: '#01dcd8', strokeWidth: 2 }}
            animationDuration={600}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Rounded bars that fade glow -> deep teal. Optional second series in red (e.g. overdue). */
export function GlowBars({
  data, keys, xKey = 'label', height = 200, colors = ['teal', 'red'], names,
}: {
  data: Record<string, any>[]; keys: string[]; xKey?: string; height?: number; colors?: ('teal' | 'red' | 'mint')[]; names?: string[];
}) {
  const id = useId().replace(/:/g, '');
  const fills = { teal: `url(#t${id})`, red: `url(#r${id})`, mint: '#daffff' };
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 0, left: -28, bottom: 0 }} barGap={3}>
          <defs>
            <linearGradient id={`t${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#01dcd8" />
              <stop offset="100%" stopColor="#037a7a" stopOpacity={0.6} />
            </linearGradient>
            <linearGradient id={`r${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff5c5c" />
              <stop offset="100%" stopColor="#ff5c5c" stopOpacity={0.35} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(218,255,255,0.05)" />
          <XAxis dataKey={xKey} tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={10} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: 'rgba(218,255,255,0.04)' }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <div className="cc-panel px-3 py-2 text-[12px]" style={{ background: '#0e171a' }}>
                  <div style={{ color: 'var(--cc-text-3)' }}>{label}</div>
                  {payload.map((p, i) => (
                    <div key={i} style={{ color: 'var(--cc-text)' }}>
                      {names?.[i] ?? String(p.dataKey)}: <b>{p.value as number}</b>
                    </div>
                  ))}
                </div>
              ) : null
            }
          />
          {keys.map((k, i) => (
            <Bar key={k} dataKey={k} fill={fills[colors[i] ?? 'teal']} radius={[6, 6, 2, 2]} maxBarSize={18} animationDuration={600} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Stacked horizontal segment bars (reference: AI-derived Comparison). */
export function SegmentBars({ value, max, color = 'var(--cc-glow)', rows = 10 }: { value: number; max: number; color?: string; rows?: number }) {
  const filled = max ? Math.round((Math.min(value, max) / max) * rows) : 0;
  return (
    <div className="flex flex-col-reverse gap-[3px]">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-[6px] rounded-[3px]" style={{ background: i < filled ? color : 'var(--cc-card-2)', boxShadow: i < filled ? `0 0 8px color-mix(in srgb, ${color} 35%, transparent)` : 'none' }} />
      ))}
    </div>
  );
}

/** Half-circle of rounded segments (reference: Quality Score). */
export function SegmentGauge({ value, label, size = 220 }: { value: number; label: string; size?: number }) {
  const segs = 22;
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * segs);
  const r = size / 2 - 18;
  const cx = size / 2;
  const cy = size / 2 + 4;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size / 2 + 30 }}>
      <svg width={size} height={size / 2 + 30}>
        <defs>
          <linearGradient id="ccGauge" x1="0" x2="1">
            <stop offset="0%" stopColor="#037a7a" />
            <stop offset="100%" stopColor="#01dcd8" />
          </linearGradient>
        </defs>
        {Array.from({ length: segs }, (_, i) => {
          const a = Math.PI - (i + 0.5) * (Math.PI / segs);
          const x1 = +(cx + Math.cos(a) * (r - 22)).toFixed(2);
          const y1 = +(cy - Math.sin(a) * (r - 22)).toFixed(2);
          const x2 = +(cx + Math.cos(a) * r).toFixed(2);
          const y2 = +(cy - Math.sin(a) * r).toFixed(2);
          return (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={10} strokeLinecap="round"
              stroke={i < filled ? 'url(#ccGauge)' : '#13201f'} style={i < filled ? { filter: 'drop-shadow(0 0 4px rgba(1,220,216,0.4))' } : undefined} />
          );
        })}
      </svg>
      <div className="absolute inset-x-0 text-center" style={{ bottom: 6 }}>
        <div className="text-[38px] leading-none tracking-[-0.03em]">{Math.round(value)}<span className="text-[20px]" style={{ color: 'var(--cc-text-2)' }}>%</span></div>
        <div className="text-[12px] mt-1" style={{ color: 'var(--cc-text-2)' }}>{label}</div>
      </div>
    </div>
  );
}

/** Thick donut with one hatched "other" slice (reference: Audience). */
export function Donut({ data, center, sub, size = 180 }: { data: { name: string; value: number }[]; center: string; sub: string; size?: number }) {
  const id = useId().replace(/:/g, '');
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const shades = DONUT_SHADES;
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <pattern id={`h${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#0e171a" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(218,255,255,0.18)" strokeWidth="2" />
          </pattern>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#0e171a" strokeWidth={24} />
        {data.map((d, i) => {
          const len = (d.value / total) * c;
          const isOther = /other|unknown/i.test(d.name);
          const el = (
            <circle key={d.name} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={24}
              stroke={isOther ? `url(#h${id})` : shades[i % shades.length]}
              strokeDasharray={`${Math.max(0, len - 3)} ${c}`} strokeDashoffset={-off} />
          );
          off += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[26px] tracking-[-0.02em]">{center}</div>
        <div className="text-[11px]" style={{ color: 'var(--cc-text-2)' }}>{sub}</div>
      </div>
    </div>
  );
}


export function Sparkline({ data, width = 96, height = 28, color = '#01dcd8' }: { data: number[]; width?: number; height?: number; color?: string }) {
  if (!data.length) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${(i / Math.max(1, data.length - 1)) * width},${height - 2 - ((v - min) / span) * (height - 4)}`);
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 3px ${color}66)` }} />
    </svg>
  );
}

/** One thin bar split into parts with value + label under each (reference: Day/Morning/Evening). */
export function StackMeter({ parts }: { parts: { label: string; value: number; color: string; display?: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div>
      <div className="flex gap-1 h-[6px]">
        {parts.map(p => (
          <div key={p.label} className="rounded-full" style={{ width: `${(p.value / total) * 100}%`, minWidth: p.value ? 6 : 0, background: p.color }} />
        ))}
      </div>
      <div className="grid mt-3" style={{ gridTemplateColumns: `repeat(${parts.length}, 1fr)` }}>
        {parts.map(p => (
          <div key={p.label}>
            <div className="text-[20px] tracking-[-0.02em]">{p.display ?? p.value}</div>
            <div className="text-[11px]" style={{ color: 'var(--cc-text-2)' }}>{p.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Rounded-square heatmap, 3 levels: hatched, deep, glow (reference: User Activity Heatmap). */
export function Heatmap({ rows, cols, values, thresholds }: { rows: string[]; cols: string[]; values: number[][]; thresholds: [number, number] }) {
  return (
    <div className="grid gap-[5px] items-center" style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(0, 1fr))` }}>
      {rows.map((r, ri) => (
        <div key={ri} className="contents">
          <div className="text-[11px] pr-2 text-right truncate max-w-[110px]" style={{ color: 'var(--cc-text-3)' }}>{r}</div>
          {cols.map((c, ci) => {
            const v = values[ri]?.[ci] ?? 0;
            const lvl = v >= thresholds[1] ? 2 : v >= thresholds[0] ? 1 : 0;
            return (
              <div key={ci} title={`${r}: ${v}`}
                className={`aspect-square rounded-[6px] ${lvl === 0 ? 'cc-hatch' : ''}`}
                style={lvl === 2 ? { background: '#01dcd8', boxShadow: '0 0 10px rgba(1,220,216,0.35)' } : lvl === 1 ? { background: '#037a7a' } : undefined}
              />
            );
          })}
        </div>
      ))}
      <div />
      {cols.map((c, i) => <div key={i} className="text-[10px] text-center" style={{ color: 'var(--cc-text-3)' }}>{c}</div>)}
    </div>
  );
}
