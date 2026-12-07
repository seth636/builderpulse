import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarCheck, CheckCircle2, ExternalLink, Gavel, Globe, Megaphone, PhoneCall, TrendingUp, TriangleAlert, Users } from 'lucide-react';
import { getClientDetail, getDecisions } from '@/lib/command/db';
import { sampleClientDetail, sampleDecisions } from '@/lib/command/sample';
import { Card, CardHeader, Empty, Kpi, SourceTag, money, num, pctChange, withBiz } from '@/components/command/ui';
import { Donut, GlowArea, GlowBars } from '@/components/command/charts';
import { DONUT_SHADES } from '@/lib/command/palette';
import { DecisionCard } from '@/components/command/interactive';

export const dynamic = 'force-dynamic';

export default async function ClientDetailPage({ params, searchParams }: { params: { slug: string }; searchParams: { b?: string } }) {
  const real = await getClientDetail(params.slug);
  const c = real ?? sampleClientDetail(params.slug);
  if (!c) notFound();
  const live = !!real;
  const b = searchParams.b || 'all';
  const decisions = ((await getDecisions('hbm')) || []).filter(d => d.clientSlug === c.slug);
  const shownDecisions = decisions.length ? decisions : live ? [] : sampleDecisions('hbm').filter(d => d.clientSlug === c.slug);
  const src = { source: 'ghl' as const, live, setup: 'Connect this client in BuilderPulse' };
  const totalLeadSources = c.leadSources.reduce((s, x) => s + x.value, 0);

  const links = [
    { href: c.links.ads, label: 'Meta Ads Manager', icon: Megaphone },
    { href: c.links.ghl, label: 'GoHighLevel', icon: PhoneCall },
    { href: c.links.website, label: 'Website', icon: Globe },
    { href: c.links.builderpulse, label: 'BuilderPulse report', icon: TrendingUp },
  ].filter(l => l.href);

  return (
    <div className="space-y-[14px]">
      <Link href={withBiz('/command/clients', b)} className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--cc-text-2)' }}>
        <ArrowLeft size={13} /> All clients
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-[-0.01em]">{c.name}</h1>
          <p className="text-[13px] mt-1" style={{ color: 'var(--cc-text-2)' }}>
            {c.packageName}{c.pm ? ` · PM ${c.pm}` : ''} · {c.overdueTasks} overdue · {shownDecisions.length} waiting on you
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {links.map(l => {
            const I = l.icon;
            const ext = l.href!.startsWith('http');
            return ext ? (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="cc-btn"><I size={13} /> {l.label} <ExternalLink size={11} /></a>
            ) : (
              <Link key={l.label} href={l.href!} className="cc-btn"><I size={13} /> {l.label}</Link>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-[14px]">
        <div className="col-span-12 sm:col-span-6 xl:col-span-3"><Kpi icon={Users} label="Leads (30 days)" value={c.leads30} delta={pctChange(c.leads30, c.leadsPrev30)} href={c.links.ghl} source={src} /></div>
        <div className="col-span-12 sm:col-span-6 xl:col-span-3"><Kpi icon={Globe} label="Website traffic" value={num(c.sessions30)} delta={pctChange(c.sessions30, c.sessionsPrev30)} source={{ ...src, source: 'ga4' }} foot="Sessions" /></div>
        <div className="col-span-12 sm:col-span-6 xl:col-span-3"><Kpi icon={Megaphone} label="Ad spend" value={money(c.spend30, 'CAD', true)} href={c.links.ads} foot={c.cpl ? `${money(c.cpl)} per lead` : 'No leads tracked'} source={{ ...src, source: 'meta' }} /></div>
        <div className="col-span-12 sm:col-span-6 xl:col-span-3"><Kpi icon={CalendarCheck} label="Appointments" value={c.appointments30} foot={`${c.calls30} calls`} href={c.links.ghl} source={src} /></div>
      </div>

      <div className="grid grid-cols-12 gap-[14px]">
        <Card className="col-span-12 xl:col-span-8">
          <CardHeader icon={TrendingUp} title="Leads vs website traffic" sub="Daily, last 30 days" right={<SourceTag {...src} />} />
          <GlowBars data={c.leadsDaily} keys={['leads']} names={['Leads']} height={150} colors={['teal']} />
          <div className="mt-2"><GlowArea data={c.leadsDaily} dataKey="sessions" height={150} fmt={{ kind: 'unit', unit: 'sessions' }} /></div>
        </Card>
        <Card className="col-span-12 xl:col-span-4">
          <CardHeader icon={Users} title="Where leads come from" right={<SourceTag {...src} />} />
          {totalLeadSources ? (
            <div className="flex flex-col items-center gap-4">
              <Donut data={c.leadSources} center={String(totalLeadSources)} sub="Leads" />
              <div className="w-full space-y-2">
                {c.leadSources.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-2 text-[12px]">
                    <span className="w-2 h-2 rounded-full" style={{ background: /other|unknown/i.test(s.name) ? '#5d7476' : DONUT_SHADES[i % DONUT_SHADES.length] }} />
                    <span style={{ color: 'var(--cc-text-2)' }}>{s.name}</span>
                    <span className="ml-auto">{Math.round((s.value / totalLeadSources) * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <Empty>No leads in 30 days. Check the GHL connection.</Empty>}
        </Card>
      </div>

      <div className="grid grid-cols-12 gap-[14px]">
        <Card className="col-span-12 xl:col-span-4">
          <CardHeader icon={Gavel} title="Needs your decision" />
          <div className="space-y-2">
            {shownDecisions.length ? shownDecisions.map(d => <DecisionCard key={d.id} d={d} />) : <Empty>Nothing waiting on you for {c.name}.</Empty>}
          </div>
        </Card>
        <Card className="col-span-12 md:col-span-6 xl:col-span-4">
          <CardHeader icon={TriangleAlert} title={`${c.overdueList.length} overdue tasks`} right={<SourceTag source="clickup" live={live} />} />
          <TaskList items={c.overdueList} overdue />
        </Card>
        <Card className="col-span-12 md:col-span-6 xl:col-span-4">
          <CardHeader icon={CheckCircle2} title="Open tasks" right={<SourceTag source="clickup" live={live} />} />
          <TaskList items={c.openList} />
        </Card>
      </div>

      <Card>
        <CardHeader icon={Users} title="Latest leads" right={<SourceTag {...src} />} />
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
          {c.recentLeads.length === 0 && <Empty>No leads yet.</Empty>}
          {c.recentLeads.map((l, i) => (
            <div key={i} className="cc-panel p-3">
              <div className="text-[13px] font-medium">{l.name}</div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--cc-text-3)' }}>
                {l.source} · {new Date(l.date).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })} · {l.status}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function TaskList({ items, overdue = false }: { items: { id: string; name: string; url?: string; list?: string; daysOverdue?: number }[]; overdue?: boolean }) {
  if (!items.length) return <Empty>{overdue ? 'Nothing overdue.' : 'No open tasks.'}</Empty>;
  return (
    <div className="space-y-1.5 max-h-[320px] overflow-y-auto cc-scroll pr-1">
      {items.map(t => (
        <a key={t.id} href={t.url} target="_blank" rel="noreferrer" className="cc-panel flex items-center gap-2 p-2.5 hover:border-[rgba(1,220,216,0.25)]">
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: overdue ? 'var(--cc-down)' : 'var(--cc-glow)' }} />
          <span className="text-[12px] truncate flex-1">{t.name}</span>
          {overdue && t.daysOverdue != null && <span className="text-[11px] shrink-0" style={{ color: 'var(--cc-down)' }}>{t.daysOverdue}d</span>}
          {!overdue && t.list && <span className="text-[11px] shrink-0" style={{ color: 'var(--cc-text-3)' }}>{t.list}</span>}
        </a>
      ))}
    </div>
  );
}
