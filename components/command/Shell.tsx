'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bell, FolderKanban, Gavel, LayoutGrid, MessageSquare, Search, Settings, Users } from 'lucide-react';
import { BUSINESSES } from '@/lib/command/businesses';
import type { ReactNode } from 'react';

const NAV = [
  { href: '/command', label: 'Overview', icon: LayoutGrid },
  { href: '/command/decisions', label: 'Decide', icon: Gavel },
  { href: '/command/clients', label: 'Clients', icon: Users },
  { href: '/command/projects', label: 'Projects', icon: FolderKanban },
  { href: '/command/talk', label: 'Talk', icon: MessageSquare },
  { href: '/command/setup', label: 'Setup', icon: Settings },
];

export default function Shell({ children, openDecisions = 0 }: { children: ReactNode; openDecisions?: number }) {
  const path = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const b = params.get('b') || 'all';
  const q = b !== 'all' ? `?b=${b}` : '';

  const setBiz = (id: string) => {
    const sp = new URLSearchParams(params.toString());
    if (id === 'all') sp.delete('b'); else sp.set('b', id);
    const s = sp.toString();
    router.push(`${path}${s ? `?${s}` : ''}`);
  };

  return (
    <div className="cc-root flex">
      {/* Left icon rail */}
      <aside className="fixed inset-y-0 left-0 w-[76px] flex flex-col items-center py-5 gap-1 z-30"
        style={{ borderRight: '1px solid var(--cc-line)', background: 'rgba(4,8,9,0.85)', backdropFilter: 'blur(12px)' }}>
        <Link href={`/command${q}`} className="mb-6 w-10 h-10 rounded-xl flex items-center justify-center text-[15px] font-semibold"
          style={{ background: 'linear-gradient(145deg,#01dcd8,#037a7a)', color: '#031c1d', boxShadow: '0 0 24px rgba(1,220,216,0.35)' }}>
          S
        </Link>
        {NAV.map(n => {
          const active = n.href === '/command' ? path === '/command' : path.startsWith(n.href);
          const I = n.icon;
          return (
            <Link key={n.href} href={`${n.href}${q}`}
              className="relative w-[60px] py-2.5 rounded-xl flex flex-col items-center gap-1 transition-colors"
              style={{ background: active ? 'rgba(1,220,216,0.10)' : 'transparent', color: active ? 'var(--cc-glow)' : 'var(--cc-text-3)' }}>
              <I size={18} strokeWidth={1.75} />
              <span className="text-[9px] uppercase tracking-[0.1em]">{n.label}</span>
              {n.label === 'Decide' && openDecisions > 0 && (
                <span className="absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-semibold flex items-center justify-center"
                  style={{ background: 'var(--cc-warn)', color: '#1a1000' }}>{openDecisions}</span>
              )}
            </Link>
          );
        })}
        <div className="mt-auto text-[10px] text-center leading-snug px-2" style={{ color: 'var(--cc-text-3)' }}>
          Decide fast.<br />Ship daily.
        </div>
      </aside>

      <div className="flex-1 ml-[76px] min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center gap-4 px-6 h-[68px]"
          style={{ background: 'rgba(4,8,9,0.8)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--cc-line)' }}>
          <div className="text-[17px] font-medium tracking-[-0.01em] w-[180px] shrink-0">
            Command <span style={{ color: 'var(--cc-glow)' }}>Center</span>
          </div>
          <nav className="flex-1 flex justify-center min-w-0 overflow-x-auto">
            <div className="cc-pill-group">
              {BUSINESSES.map(x => (
                <button key={x.id} className="cc-pill" data-active={b === x.id} onClick={() => setBiz(x.id)}>{x.short}</button>
              ))}
            </div>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <Link href={`/command/talk${q}`} className="cc-icon-btn" aria-label="Search or ask"><Search size={16} strokeWidth={1.75} /></Link>
            <Link href={`/command/decisions${q}`} className="cc-icon-btn relative" aria-label="Decisions">
              <Bell size={16} strokeWidth={1.75} />
              {openDecisions > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: 'var(--cc-warn)' }} />}
            </Link>
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-semibold"
              style={{ background: 'var(--cc-mint)', color: '#031c1d' }}>SV</div>
          </div>
        </header>
        <main className="p-6 max-w-[1600px] mx-auto">{children}</main>
      </div>
    </div>
  );
}
