import Link from 'next/link';
import { ArrowDown, ArrowUp, ArrowUpRight, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { SourceId } from '@/lib/command/types';

type Icon = LucideIcon;

export function Card({ children, className = '', hero = false, style }: { children: ReactNode; className?: string; hero?: boolean; style?: React.CSSProperties }) {
  return <section className={`cc-card ${hero ? 'cc-hero' : ''} ${className}`} style={style}>{children}</section>;
}

export function CardHeader({ icon: I, title, right, sub }: { icon?: Icon; title: ReactNode; right?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-[14px] font-medium" style={{ color: 'var(--cc-text)' }}>
          {I && <I size={15} strokeWidth={1.75} style={{ color: 'var(--cc-text-2)' }} />}
          <span className="truncate">{title}</span>
        </h3>
        {sub && <p className="text-[12px] mt-1" style={{ color: 'var(--cc-text-3)' }}>{sub}</p>}
      </div>
      {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
    </div>
  );
}

export function OpenButton({ href, label = 'Open' }: { href?: string; label?: string }) {
  if (!href) return null;
  const external = href.startsWith('http');
  const cls = 'cc-icon-btn';
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls} aria-label={label} title={label}>
      <ArrowUpRight size={16} strokeWidth={1.75} />
    </a>
  ) : (
    <Link href={href} className={cls} aria-label={label} title={label}>
      <ArrowUpRight size={16} strokeWidth={1.75} />
    </Link>
  );
}

export function Delta({ value, suffix = '%', invert = false }: { value: number | null | undefined; suffix?: string; invert?: boolean }) {
  if (value == null || !isFinite(value)) return null;
  const good = invert ? value <= 0 : value >= 0;
  const color = good ? 'var(--cc-up)' : 'var(--cc-down)';
  const A = value >= 0 ? ArrowUp : ArrowDown;
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full text-[11px] font-medium px-2 py-[2px]"
      style={{ color, background: `color-mix(in srgb, ${color} 18%, transparent)` }}
    >
      <A size={11} strokeWidth={2.25} />
      {Math.abs(value).toFixed(Math.abs(value) < 10 && suffix === '%' ? 1 : 0)}
      {suffix}
    </span>
  );
}

export function pctChange(cur: number, prev: number) {
  if (!prev) return null;
  return ((cur - prev) / prev) * 100;
}

const SOURCE_NAME: Record<SourceId, string> = {
  stripe: 'Stripe', clickup: 'ClickUp', meta: 'Meta Ads', instagram: 'Meta + YouTube', facebook: 'Facebook',
  youtube: 'YouTube', ghl: 'GoHighLevel', ga4: 'GA4', calendar: 'Google Calendar', weather: 'Open-Meteo',
  grok: 'Grok + Claude', claude: 'Claude', builderpulse: 'Command Center',
};

export function SourceTag({ source, live, setup }: { source: SourceId; live: boolean; setup?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em]"
      style={{ color: live ? 'var(--cc-text-3)' : 'var(--cc-warn)' }}
      title={live ? `Live from ${SOURCE_NAME[source]}` : setup}
    >
      {live ? <span className="cc-live-dot" /> : <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--cc-warn)' }} />}
      {live ? SOURCE_NAME[source] : 'Sample'}
    </span>
  );
}

export function Kpi({
  icon, label, value, suffix, delta, deltaInvert, href, foot, source, children,
}: {
  icon: Icon; label: string; value: ReactNode; suffix?: string; delta?: number | null; deltaInvert?: boolean;
  href?: string; foot?: ReactNode; source?: { source: SourceId; live: boolean; setup?: string }; children?: ReactNode;
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader icon={icon} title={<span style={{ color: 'var(--cc-text-2)', fontWeight: 400 }}>{label}</span>} right={<OpenButton href={href} />} />
      <div className="flex items-end gap-3 mt-auto">
        <div className="text-[40px] leading-none font-normal tracking-[-0.03em]">
          {value}
          {suffix && <span className="text-[20px] ml-1" style={{ color: 'var(--cc-text-2)' }}>{suffix}</span>}
        </div>
        <div className="pb-1"><Delta value={delta} invert={deltaInvert} /></div>
      </div>
      {children}
      {(foot || source) && (
        <div className="flex items-center justify-between gap-2 mt-3 text-[12px]" style={{ color: 'var(--cc-text-3)' }}>
          <span className="truncate">{foot}</span>
          {source && <SourceTag {...source} />}
        </div>
      )}
    </Card>
  );
}

export function AiNote({ from, children }: { from: 'grok' | 'claude'; children: ReactNode }) {
  const color = from === 'grok' ? 'var(--cc-grok)' : 'var(--cc-claude)';
  return (
    <div className="cc-panel flex gap-2.5 p-3 text-[12px] leading-relaxed" style={{ color: 'var(--cc-text-2)' }}>
      <Sparkles size={14} strokeWidth={1.75} className="shrink-0 mt-[2px]" style={{ color }} />
      <p><b style={{ color, fontWeight: 600 }}>{from === 'grok' ? 'Grok note:' : 'Claude note:'}</b> {children}</p>
    </div>
  );
}

export function FromBadge({ from }: { from: string }) {
  const map: Record<string, [string, string]> = {
    grok: ['Grok', 'var(--cc-grok)'], claude: ['Claude', 'var(--cc-claude)'],
    clickup: ['ClickUp', 'var(--cc-text-2)'], seth: ['You', 'var(--cc-glow)'],
  };
  const [name, color] = map[from] ?? [from, 'var(--cc-text-2)'];
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      {name}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="cc-panel p-4 text-[12px] text-center" style={{ color: 'var(--cc-text-3)' }}>{children}</div>;
}

export const money = (n: number, cur = 'CAD', compact = false) =>
  new Intl.NumberFormat('en-CA', {
    style: 'currency', currency: cur, minimumFractionDigits: 0, maximumFractionDigits: compact && Math.abs(n) >= 1000 ? 1 : 0,
    notation: compact && Math.abs(n) >= 10000 ? 'compact' : 'standard',
  }).format(n);

export const num = (n: number) =>
  new Intl.NumberFormat('en-CA', { notation: n >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);

export function withBiz(href: string, b: string) {
  return b && b !== 'all' ? `${href}${href.includes('?') ? '&' : '?'}b=${b}` : href;
}
