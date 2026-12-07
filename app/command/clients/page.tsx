import Link from 'next/link';
import { Users } from 'lucide-react';
import { getClientRows } from '@/lib/command/db';
import { sampleClients } from '@/lib/command/sample';
import { Card, CardHeader, Delta, SourceTag, money, num, pctChange, withBiz } from '@/components/command/ui';
import { Sparkline } from '@/components/command/charts';

export const dynamic = 'force-dynamic';

export default async function ClientsPage({ searchParams }: { searchParams: { b?: string } }) {
  const rows = await getClientRows();
  const live = !!rows;
  const clients = (rows ?? sampleClients()).sort((a, b) => (b.overdueTasks + b.decisions * 3) - (a.overdueTasks + a.decisions * 3));
  const b = searchParams.b || 'all';
  return (
    <div className="space-y-[14px]">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.01em]">{clients.length} HBM clients</h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--cc-text-2)' }}>Sorted by who needs you most. Last 30 days.</p>
        </div>
        <SourceTag source="ghl" live={live} setup="Clients load from BuilderPulse" />
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-[14px]">
        {clients.map(c => (
          <Link key={c.slug} href={withBiz(`/command/clients/${c.slug}`, b)} className="cc-card block">
            <CardHeader icon={Users} title={c.name} sub={`${c.packageName}${c.pm ? ` · PM ${c.pm}` : ''}`}
              right={c.decisions > 0 ? <span className="text-[11px] rounded-full px-2 py-0.5" style={{ background: 'rgba(255,181,71,0.15)', color: 'var(--cc-warn)' }}>{c.decisions} to decide</span> : undefined} />
            <div className="grid grid-cols-3 gap-3">
              <div><div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Leads</div><div className="text-[22px]">{c.leads30}</div><Delta value={pctChange(c.leads30, c.leadsPrev30)} /></div>
              <div><div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Traffic</div><div className="text-[22px]">{num(c.sessions30)}</div><Delta value={pctChange(c.sessions30, c.sessionsPrev30)} /></div>
              <div><div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>CPL</div><div className="text-[22px]">{c.cpl ? money(c.cpl) : '–'}</div></div>
            </div>
            <div className="flex items-center justify-between mt-4 text-[12px]">
              <span style={{ color: c.overdueTasks ? 'var(--cc-down)' : 'var(--cc-text-3)' }}>{c.overdueTasks} overdue · {c.openTasks} open</span>
              <Sparkline data={c.leadTrend} width={90} height={24} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
