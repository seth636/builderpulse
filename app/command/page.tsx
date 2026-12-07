import Link from 'next/link';
import {
  Bot, Briefcase, CalendarDays, CheckCircle2, CircleDollarSign, Clock, Cloud, CloudRain, CloudSnow, CloudSun,
  FolderKanban, Gavel, Megaphone, Radio, Sun, Target, TrendingUp, TriangleAlert, Users, Wallet,
} from 'lucide-react';
import { getOverview } from '@/lib/command/overview';
import { getBusiness } from '@/lib/command/businesses';
import type { OverviewData, WeatherData } from '@/lib/command/types';
import { AiNote, Card, CardHeader, Delta, Empty, FromBadge, Kpi, OpenButton, SourceTag, money, num, pctChange, withBiz } from '@/components/command/ui';
import { Donut, GlowArea, Heatmap, SegmentBars, SegmentGauge, Sparkline, StackMeter } from '@/components/command/charts';
import { DONUT_SHADES } from '@/lib/command/palette';
import { DecisionCard, Priorities, TalkBox, TasksChart } from '@/components/command/interactive';
import { SocialIcon } from '@/components/command/SocialIcon';

export const dynamic = 'force-dynamic';

function WeatherIcon({ code, size = 18 }: { code: number; size?: number }) {
  const p = { size, strokeWidth: 1.5 };
  if (code === 0 || code === 1) return <Sun {...p} style={{ color: '#ffd27a' }} />;
  if (code === 2) return <CloudSun {...p} style={{ color: 'var(--cc-mint)' }} />;
  if (code >= 71 && code <= 86 && code !== 80 && code !== 81 && code !== 82) return <CloudSnow {...p} style={{ color: 'var(--cc-mint)' }} />;
  if (code >= 51) return <CloudRain {...p} style={{ color: 'var(--cc-mint)' }} />;
  return <Cloud {...p} style={{ color: 'var(--cc-text-2)' }} />;
}

function greeting() {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Vancouver' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** One plain sentence: the most important thing right now. */
function headline(d: OverviewData) {
  const open = d.decisions.data.filter(x => x.status === 'open');
  const t = d.tasks.data;
  const completion = t.completedLastWeek + t.overdue ? Math.round((t.completedLastWeek / (t.completedLastWeek + t.overdue)) * 100) : 100;
  if (open.some(x => x.urgency === 'high')) {
    const x = open.find(y => y.urgency === 'high')!;
    return { big: `${open.length}`, text: `decisions are waiting on you. Start with "${x.title}"`, cta: 'Decide now', href: '/command/decisions' };
  }
  if (t.overdue > 5) return { big: `${t.overdue}`, text: `overdue tasks are holding the team back. Clear them to lift completion from ${completion}%.`, cta: 'See overdue', href: '#tasks' };
  const pace = pctChange(d.revenue.data.mtd, d.revenue.data.lastMonthSamePoint);
  if (pace != null) return { big: `${Math.abs(Math.round(pace))}%`, text: pace >= 0 ? 'ahead of last month on revenue. Keep the pipeline full.' : 'behind last month on revenue. Push the proposals in your pipeline.', cta: 'View revenue', href: '#revenue' };
  return { big: `${completion}%`, text: 'task completion last week. Protect your deep work blocks.', cta: 'Plan the week', href: '#priorities' };
}

function WeatherCard({ w, live }: { w: WeatherData; live: boolean }) {
  return (
    <Card className="overflow-hidden" style={{
      background: 'radial-gradient(260px 160px at 90% 0%, rgba(218,255,255,0.12), transparent 70%), linear-gradient(160deg, #0d1d20, #0a1113 60%)',
    }}>
      <CardHeader icon={CloudSun} title="Kelowna" right={<SourceTag source="weather" live={live} />} />
      <div className="flex items-center gap-4">
        <WeatherIcon code={w.code} size={40} />
        <div>
          <div className="text-[44px] leading-none tracking-[-0.04em] cc-glow-text">{w.tempC}°</div>
          <div className="text-[12px] mt-1" style={{ color: 'var(--cc-text-2)' }}>{w.label} · Feels {w.feelsC}°</div>
        </div>
        <div className="ml-auto text-right text-[12px] leading-6" style={{ color: 'var(--cc-text-2)' }}>
          <div>H {w.high}° · L {w.low}°</div>
          <div>Wind {w.windKmh} km/h</div>
        </div>
      </div>
      <div className="grid grid-cols-5 gap-1.5 mt-4">
        {w.days.slice(0, 5).map(d => (
          <div key={d.day} className="cc-panel py-2 flex flex-col items-center gap-1">
            <span className="text-[10px]" style={{ color: 'var(--cc-text-3)' }}>{d.day}</span>
            <WeatherIcon code={d.code} size={16} />
            <span className="text-[12px]">{d.high}°</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default async function CommandOverview({ searchParams }: { searchParams: { b?: string } }) {
  const biz = getBusiness(searchParams.b);
  const d = await getOverview(biz.id);
  const b = biz.id;
  const rev = d.revenue.data;
  const t = d.tasks.data;
  const openDecisions = d.decisions.data.filter(x => x.status === 'open');
  const h = headline(d);
  const completion = t.completedLastWeek + t.overdue ? (t.completedLastWeek / (t.completedLastWeek + t.overdue)) * 100 : 100;
  const revPace = rev.lastMonthSamePoint ? Math.min(100, (rev.mtd / rev.lastMonthSamePoint) * 100) : 50;
  const score = Math.round(completion * 0.45 + revPace * 0.35 + (openDecisions.length <= 3 ? 20 : Math.max(0, 20 - (openDecisions.length - 3) * 4)));
  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Vancouver' });

  const grokCount = d.feed.data.filter(f => f.from === 'grok').length;
  const claudeCount = d.feed.data.filter(f => f.from === 'claude').length;

  return (
    <div className="space-y-[14px]">
      {/* Page title row */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-1">
        <div>
          <div className="text-[12px] mb-1" style={{ color: 'var(--cc-text-3)' }}>{dateLabel}</div>
          <h1 className="text-[26px] font-medium tracking-[-0.01em]">
            {greeting()}, Seth. <span style={{ color: 'var(--cc-text-2)' }}>Here is {b === 'all' ? 'everything' : biz.name} at a glance.</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="cc-btn"><CalendarDays size={13} /> Month to date</span>
          <Link href={withBiz('/command/decisions', b)} className="cc-btn-glow">
            <Gavel size={14} /> {openDecisions.length} to decide
          </Link>
        </div>
      </div>

      {/* Row 1: KPIs + weather */}
      <div className="grid grid-cols-12 gap-[14px]">
        <div className="col-span-12 md:col-span-6 xl:col-span-3">
          <Kpi icon={CircleDollarSign} label="Revenue month to date" value={money(rev.mtd, rev.currency, true)}
            delta={pctChange(rev.mtd, rev.lastMonthSamePoint)} href={d.revenue.link}
            foot={<>Today <b style={{ color: 'var(--cc-text)' }}>{money(rev.today, rev.currency)}</b></>} source={d.revenue}>
            <div className="mt-3"><Sparkline data={rev.daily.map(p => p.value)} width={220} height={30} /></div>
          </Kpi>
        </div>
        <div className="col-span-12 md:col-span-6 xl:col-span-3">
          <Kpi icon={CheckCircle2} label="Tasks done last week" value={t.completedLastWeek}
            delta={pctChange(t.completedLastWeek, t.completedWeekBefore)} href={d.tasks.link}
            foot={<>{t.open} open · {t.dueToday} due today</>} source={d.tasks}>
            <div className="mt-3"><Sparkline data={t.weekly.map(w => w.completed)} width={220} height={30} /></div>
          </Kpi>
        </div>
        <div className="col-span-12 md:col-span-6 xl:col-span-3">
          <Kpi icon={TriangleAlert} label="Overdue right now" value={<span style={{ color: t.overdue ? 'var(--cc-down)' : 'var(--cc-text)' }}>{t.overdue}</span>}
            delta={pctChange(t.daily[t.daily.length - 1]?.overdue ?? 0, t.daily[t.daily.length - 8]?.overdue ?? 0)} deltaInvert
            href={d.tasks.link} foot={<>{t.needsDecision} need your sign-off</>} source={d.tasks}>
            <div className="mt-3"><Sparkline data={t.daily.map(x => x.overdue)} width={220} height={30} color="#ff5c5c" /></div>
          </Kpi>
        </div>
        <div className="col-span-12 md:col-span-6 xl:col-span-3">
          <WeatherCard w={d.weather.data} live={d.weather.live} />
        </div>
      </div>

      {/* Row 2: revenue trend | decisions | calendar */}
      <div className="grid grid-cols-12 gap-[14px]">
        <Card className="col-span-12 xl:col-span-6" >
          <div id="revenue" />
          <CardHeader icon={TrendingUp} title="Daily revenue" sub={`${b === 'all' ? 'All businesses' : biz.name} · Stripe charges, net of refunds`}
            right={<><SourceTag {...d.revenue} /><OpenButton href={d.revenue.link} /></>} />
          <GlowArea data={rev.daily} fmt={{ kind: 'money', currency: rev.currency }} height={230} />
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="cc-panel p-3">
              <div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Last month, same day</div>
              <div className="text-[18px] mt-0.5">{money(rev.lastMonthSamePoint, rev.currency, true)}</div>
            </div>
            <div className="cc-panel p-3">
              <div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Open invoices</div>
              <div className="text-[18px] mt-0.5" style={{ color: rev.openInvoices ? 'var(--cc-warn)' : undefined }}>{money(rev.openInvoices, rev.currency, true)}</div>
            </div>
            <div className="cc-panel p-3">
              <div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Invoices unpaid</div>
              <div className="text-[18px] mt-0.5">{rev.openInvoiceCount}</div>
            </div>
          </div>
        </Card>

        <Card className="col-span-12 md:col-span-6 xl:col-span-3 flex flex-col">
          <CardHeader icon={Gavel} title={`${openDecisions.length} decisions waiting`} sub="Click an option. Claude and Grok get it."
            right={<OpenButton href={withBiz('/command/decisions', b)} />} />
          <div className="space-y-2 flex-1 overflow-y-auto cc-scroll max-h-[360px] pr-1">
            {openDecisions.length ? openDecisions.slice(0, 4).map(x => <DecisionCard key={x.id} d={x} compact />) : <Empty>Nothing waiting. Nice.</Empty>}
          </div>
          <div className="mt-3 flex justify-end"><SourceTag source="builderpulse" live={d.decisions.live} setup={d.decisions.setup} /></div>
        </Card>

        <Card className="col-span-12 md:col-span-6 xl:col-span-3 flex flex-col">
          <CardHeader icon={CalendarDays} title="Today" sub={`${d.calendar.data.length} events`}
            right={<><SourceTag {...d.calendar} /><OpenButton href={d.calendar.link} /></>} />
          <div className="space-y-1.5 flex-1 overflow-y-auto cc-scroll max-h-[380px] pr-1">
            {d.calendar.data.length === 0 && <Empty>Clear calendar. Block deep work.</Empty>}
            {d.calendar.data.map(e => {
              const s = new Date(e.start);
              const en = new Date(e.end);
              const nowMs = now.getTime();
              const live = nowMs >= s.getTime() && nowMs < en.getTime();
              const past = nowMs >= en.getTime();
              return (
                <a key={e.id} href={e.link} target="_blank" rel="noreferrer" className="flex gap-3 rounded-xl p-2.5 transition-colors"
                  style={{ background: live ? 'rgba(1,220,216,0.08)' : 'transparent', border: `1px solid ${live ? 'rgba(1,220,216,0.3)' : 'transparent'}`, opacity: past ? 0.45 : 1 }}>
                  <div className="w-[3px] rounded-full" style={{ background: live ? 'var(--cc-glow)' : 'var(--cc-deep)' }} />
                  <div className="min-w-0">
                    <div className="text-[13px] truncate">{e.title}</div>
                    <div className="text-[11px] flex items-center gap-1" style={{ color: 'var(--cc-text-3)' }}>
                      <Clock size={10} />
                      {e.allDay ? 'All day' : `${s.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Vancouver' })} – ${en.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Vancouver' })}`}
                      {live && <span className="ml-1 font-medium" style={{ color: 'var(--cc-glow)' }}>Now</span>}
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Row 3: hero insight | tasks | Grok vs Claude */}
      <div className="grid grid-cols-12 gap-[14px]">
        <Card hero className="col-span-12 md:col-span-6 xl:col-span-3 flex flex-col">
          <span className="self-start inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px]" style={{ background: 'rgba(4,8,9,0.35)', color: 'var(--cc-mint)' }}>
            <Target size={12} /> Focus
          </span>
          <p className="text-[24px] leading-[1.25] mt-5 tracking-[-0.01em]" style={{ color: '#f2fbfb' }}>
            <span className="rounded-lg px-1.5" style={{ background: 'var(--cc-mint)', color: '#031c1d' }}>{h.big}</span> {h.text}
          </p>
          <Link href={withBiz(h.href, b)} className="mt-auto pt-6 self-start text-[13px] font-medium underline underline-offset-4" style={{ color: 'var(--cc-mint)' }}>
            {h.cta}
          </Link>
          <div className="flex gap-1 mt-4">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="h-3 flex-1 rounded-[4px]" style={{ background: i < Math.round(completion / (100 / 12)) ? 'rgba(218,255,255,0.85)' : 'rgba(4,8,9,0.3)' }} />
            ))}
          </div>
          <div className="text-[11px] mt-1.5" style={{ color: 'rgba(218,255,255,0.7)' }}>{Math.round(completion)}% of last week&apos;s work shipped on time</div>
        </Card>

        <Card className="col-span-12 md:col-span-6 xl:col-span-5">
          <div id="tasks" />
          <CardHeader icon={CheckCircle2} title="ClickUp: done vs overdue" sub="Your tasks across every space"
            right={<><SourceTag {...d.tasks} /><OpenButton href={d.tasks.link} /></>} />
          <TasksChart tasks={t} />
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-[28px] tracking-[-0.02em]">{t.completedLastWeek}</span>
                <span className="text-[12px]" style={{ color: 'var(--cc-text-2)' }}>Done last week</span>
              </div>
              <SegmentBars value={t.completedLastWeek} max={Math.max(t.completedLastWeek, t.completedWeekBefore, 1) * 1.2} rows={6} />
            </div>
            <div>
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-[28px] tracking-[-0.02em]" style={{ color: 'var(--cc-down)' }}>{t.overdue}</span>
                <span className="text-[12px]" style={{ color: 'var(--cc-text-2)' }}>Overdue now</span>
              </div>
              <SegmentBars value={t.overdue} max={Math.max(t.overdue, 10)} rows={6} color="var(--cc-down)" />
            </div>
          </div>
        </Card>

        <Card className="col-span-12 xl:col-span-4 flex flex-col">
          <CardHeader icon={Radio} title="Grok + Claude" sub="What your two operators are saying"
            right={<SourceTag source="grok" live={d.feed.live} setup={d.feed.setup} />} />
          <StackMeter parts={[
            { label: 'Grok updates', value: grokCount, color: 'var(--cc-grok)' },
            { label: 'Claude updates', value: claudeCount, color: 'var(--cc-claude)' },
            { label: 'Need you', value: d.feed.data.filter(f => f.kind === 'decision').length, color: 'var(--cc-warn)' },
          ]} />
          <div className="space-y-2 mt-4 overflow-y-auto cc-scroll max-h-[260px] pr-1 flex-1">
            {d.feed.data.slice(0, 8).map(f => (
              <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="block cc-panel p-3 hover:border-[rgba(1,220,216,0.25)]">
                <div className="flex items-center gap-2 text-[11px] mb-1" style={{ color: 'var(--cc-text-3)' }}>
                  <FromBadge from={f.from} />
                  <span>{new Date(f.at).toLocaleString('en-CA', { hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric', timeZone: 'America/Vancouver' })}</span>
                  {f.kind === 'decision' && <span className="ml-auto" style={{ color: 'var(--cc-warn)' }}>Needs you</span>}
                  {f.kind === 'alert' && <span className="ml-auto" style={{ color: 'var(--cc-down)' }}>Alert</span>}
                </div>
                <p className="text-[12px] leading-relaxed line-clamp-3" style={{ color: 'var(--cc-text-2)' }}>{f.text}</p>
              </a>
            ))}
          </div>
          <div className="mt-3"><TalkBox business={b} compact /></div>
        </Card>
      </div>

      {/* Row 4: HBM ads | Socials | Revenue mix or pipeline */}
      {(d.ads || d.social || d.pipeline) && (
        <div className="grid grid-cols-12 gap-[14px]">
          {d.ads && (
            <Card className="col-span-12 md:col-span-6 xl:col-span-4">
              <CardHeader icon={Megaphone} title="HBM ads (last 30 days)" sub="Home Builder Marketers' own Meta account"
                right={<><SourceTag {...d.ads} /><OpenButton href={d.ads.link} label="Open Ads Manager" /></>} />
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div><div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Spend</div><div className="text-[20px]">{money(d.ads.data.spend30, 'CAD', true)}</div><Delta value={pctChange(d.ads.data.spend30, d.ads.data.spendPrev)} invert /></div>
                <div><div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Leads</div><div className="text-[20px]">{d.ads.data.leads30}</div><Delta value={pctChange(d.ads.data.leads30, d.ads.data.leadsPrev)} /></div>
                <div><div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>Cost per lead</div><div className="text-[20px]">{money(d.ads.data.cpl30)}</div><div className="text-[11px]" style={{ color: 'var(--cc-text-3)' }}>CTR {d.ads.data.ctr30.toFixed(2)}%</div></div>
              </div>
              <GlowArea data={d.ads.data.daily} dataKey="leads" height={140} fmt={{ kind: 'unit', unit: 'leads' }} yTicks={false} />
            </Card>
          )}
          {d.social && (
            <Card className="col-span-12 md:col-span-6 xl:col-span-4">
              <CardHeader icon={Users} title="Seth Van Daele socials" sub="Followers · reach and posts last 7 days" right={<SourceTag {...d.social} />} />
              <div className="space-y-2">
                {d.social.data.map(s => (
                  <a key={s.network} href={s.url} target="_blank" rel="noreferrer" className="cc-panel flex items-center gap-3 p-3 hover:border-[rgba(1,220,216,0.25)]">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(1,220,216,0.10)', color: 'var(--cc-glow)' }}>
                      <SocialIcon network={s.network} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[18px] tracking-[-0.02em]">{num(s.followers)}</span>
                        {s.followersDelta7 > 0 && <span className="text-[11px]" style={{ color: 'var(--cc-up)' }}>+{s.followersDelta7}</span>}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--cc-text-3)' }}>
                        {s.network === 'youtube' ? 'Subscribers' : 'Followers'} · {s.posts7} posts{s.reach7 ? ` · ${num(s.reach7)} reach` : ''}
                      </div>
                      {s.topPost && <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--cc-text-2)' }}>Latest: {s.topPost}</div>}
                    </div>
                    {s.trend.length > 1 && <Sparkline data={s.trend} width={70} height={26} />}
                  </a>
                ))}
              </div>
            </Card>
          )}
          {d.pipeline && (
            <Card className="col-span-12 xl:col-span-4">
              <CardHeader icon={Briefcase} title="HBM sales pipeline" sub="Open deals by stage"
                right={<><SourceTag {...d.pipeline} /><OpenButton href={d.pipeline.link} /></>} />
              <div className="space-y-3">
                {d.pipeline.data.map((s, i, arr) => {
                  const max = Math.max(...arr.map(x => x.count), 1);
                  return (
                    <div key={s.stage}>
                      <div className="flex justify-between text-[12px] mb-1">
                        <span style={{ color: 'var(--cc-text-2)' }}>{s.stage}</span>
                        <span>{s.count}{s.value ? <span style={{ color: 'var(--cc-text-3)' }}> · {money(s.value, 'CAD', true)}</span> : null}</span>
                      </div>
                      <div className="h-[8px] rounded-full" style={{ background: 'var(--cc-card-2)' }}>
                        <div className="h-full rounded-full" style={{ width: `${(s.count / max) * 100}%`, background: `linear-gradient(90deg, #037a7a, ${DONUT_SHADES[i % 3]})` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4">
                <AiNote from="claude">Follow up on every proposal older than 5 days. That is where this month&apos;s revenue is hiding.</AiNote>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Row 5: clients | priorities + projects */}
      <div className="grid grid-cols-12 gap-[14px]">
        {d.clients ? (
          <Card className="col-span-12 xl:col-span-8">
            <CardHeader icon={Users} title="HBM clients" sub="Last 30 days. Click a client for the full picture."
              right={<><SourceTag {...d.clients} /><OpenButton href={withBiz('/command/clients', b)} /></>} />
            <div className="overflow-x-auto cc-scroll">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-[11px]" style={{ color: 'var(--cc-text-3)' }}>
                    <th className="font-normal pb-2">Client</th>
                    <th className="font-normal pb-2">Leads</th>
                    <th className="font-normal pb-2">Traffic</th>
                    <th className="font-normal pb-2">CPL</th>
                    <th className="font-normal pb-2">Overdue</th>
                    <th className="font-normal pb-2">Health</th>
                    <th className="font-normal pb-2">14-day leads</th>
                    <th className="font-normal pb-2 text-right">Go to</th>
                  </tr>
                </thead>
                <tbody>
                  {d.clients.data.map(c => (
                    <tr key={c.slug} style={{ borderTop: '1px solid var(--cc-line)' }}>
                      <td className="py-2.5 pr-3">
                        <Link href={withBiz(`/command/clients/${c.slug}`, b)} className="hover:underline font-medium">{c.name}</Link>
                        {c.decisions > 0 && <span className="ml-2 text-[10px] rounded-full px-1.5 py-[1px]" style={{ background: 'rgba(255,181,71,0.15)', color: 'var(--cc-warn)' }}>{c.decisions} decide</span>}
                      </td>
                      <td className="py-2.5 pr-3">{c.leads30} <Delta value={pctChange(c.leads30, c.leadsPrev30)} /></td>
                      <td className="py-2.5 pr-3">{num(c.sessions30)}</td>
                      <td className="py-2.5 pr-3">{c.cpl ? money(c.cpl) : '–'}</td>
                      <td className="py-2.5 pr-3" style={{ color: c.overdueTasks ? 'var(--cc-down)' : 'var(--cc-text-3)' }}>{c.overdueTasks}<span style={{ color: 'var(--cc-text-3)' }}> / {c.openTasks}</span></td>
                      <td className="py-2.5 pr-3">
                        {c.health != null ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="w-10 h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--cc-card-2)' }}>
                              <span className="block h-full" style={{ width: `${c.health}%`, background: c.health >= 70 ? 'var(--cc-glow)' : c.health >= 50 ? 'var(--cc-warn)' : 'var(--cc-down)' }} />
                            </span>
                            {c.health}
                          </span>
                        ) : '–'}
                      </td>
                      <td className="py-2.5 pr-3"><Sparkline data={c.leadTrend} width={80} height={22} /></td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        {c.links.ads && <a className="cc-btn mr-1" style={{ padding: '4px 10px' }} href={c.links.ads} target="_blank" rel="noreferrer">Ads</a>}
                        {c.links.ghl && <a className="cc-btn" style={{ padding: '4px 10px' }} href={c.links.ghl} target="_blank" rel="noreferrer">GHL</a>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <Card className="col-span-12 xl:col-span-8">
            <CardHeader icon={FolderKanban} title="Projects" sub={`${biz.name}`} right={<OpenButton href={withBiz('/command/projects', b)} />} />
            <ProjectGrid d={d} />
          </Card>
        )}

        <Card className="col-span-12 xl:col-span-4">
          <div id="priorities" />
          <CardHeader icon={Target} title="Main priorities" sub="Check off as you go" right={<SourceTag source="builderpulse" live={d.priorities.live} setup={d.priorities.setup} />} />
          <Priorities items={d.priorities.data} business={b} sample={!d.priorities.live} />
        </Card>
      </div>

      {/* Row 6: projects | lead heatmap | operator score */}
      <div className="grid grid-cols-12 gap-[14px]">
        {d.clients && (
          <Card className="col-span-12 xl:col-span-5">
            <CardHeader icon={FolderKanban} title="Projects" sub="Internal and side projects" right={<OpenButton href={withBiz('/command/projects', b)} />} />
            <ProjectGrid d={d} />
          </Card>
        )}
        {d.clients && (
          <Card className="col-span-12 md:col-span-7 xl:col-span-4">
            <CardHeader icon={Bot} title="Lead activity by client" sub="Last 14 days" right={<SourceTag {...d.clients} />} />
            <Heatmap
              rows={d.clients.data.slice(0, 8).map(c => c.name)}
              cols={Array.from({ length: 14 }, (_, i) => (i % 2 === 0 ? String(new Date(Date.now() - (13 - i) * 86400000).getDate()) : ''))}
              values={d.clients.data.slice(0, 8).map(c => c.leadTrend)}
              thresholds={[1, 3]}
            />
            <div className="flex items-center gap-4 mt-3 text-[11px]" style={{ color: 'var(--cc-text-3)' }}>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded cc-hatch" />0</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: '#037a7a' }} />1-2</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: '#01dcd8' }} />3+</span>
            </div>
          </Card>
        )}
        <Card className={`col-span-12 ${d.clients ? 'md:col-span-5 xl:col-span-3' : 'md:col-span-6'}`}>
          <CardHeader icon={Wallet} title="Operator score" sub="Tasks shipped, revenue pace, decisions cleared" />
          <SegmentGauge value={score} label="This week" />
          <div className="mt-3 text-[12px] leading-relaxed text-center" style={{ color: 'var(--cc-text-2)' }}>
            {score >= 75 ? 'Strong week. Protect it.' : score >= 55 ? 'Solid. Clear decisions to push it up.' : 'Off pace. Clear overdue work first.'}
          </div>
        </Card>
        {!d.clients && (
          <Card className="col-span-12 md:col-span-6">
            <CardHeader icon={CircleDollarSign} title="Revenue by business" sub="Month to date" right={<SourceTag {...d.revenueByBusiness} />} />
            <div className="flex items-center gap-6">
              <Donut data={d.revenueByBusiness.data} center={money(d.revenueByBusiness.data.reduce((s, x) => s + x.value, 0), 'CAD', true)} sub="Total" />
              <RevenueLegend d={d} />
            </div>
          </Card>
        )}
      </div>

      {b === 'all' && d.clients && (
        <div className="grid grid-cols-12 gap-[14px]">
          <Card className="col-span-12 md:col-span-6">
            <CardHeader icon={CircleDollarSign} title="Revenue by business" sub="Month to date" right={<SourceTag {...d.revenueByBusiness} />} />
            <div className="flex items-center gap-6">
              <Donut data={d.revenueByBusiness.data} center={money(d.revenueByBusiness.data.reduce((s, x) => s + x.value, 0), 'CAD', true)} sub="Total" />
              <RevenueLegend d={d} />
            </div>
          </Card>
          <Card className="col-span-12 md:col-span-6">
            <CardHeader icon={Bot} title="Talk to Claude and Grok" sub="Your note goes to both. Claude replies here." />
            <TalkBox business={b} />
          </Card>
        </div>
      )}
    </div>
  );
}

function RevenueLegend({ d }: { d: OverviewData }) {
  const total = d.revenueByBusiness.data.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div className="flex-1 space-y-2.5">
      {d.revenueByBusiness.data.map((x, i) => (
        <div key={x.name} className="flex items-center gap-2 text-[12px]">
          <span className="w-2 h-2 rounded-full" style={{ background: DONUT_SHADES[i % DONUT_SHADES.length] }} />
          <span style={{ color: 'var(--cc-text-2)' }}>{x.name}</span>
          <span className="ml-auto">{money(x.value, 'CAD', true)}</span>
          <span className="w-10 text-right" style={{ color: 'var(--cc-text-3)' }}>{Math.round((x.value / total) * 100)}%</span>
        </div>
      ))}
    </div>
  );
}

function ProjectGrid({ d }: { d: OverviewData }) {
  const statusColor: Record<string, string> = { active: 'var(--cc-glow)', paused: 'var(--cc-warn)', shipped: 'var(--cc-up)', idea: 'var(--cc-text-3)' };
  return (
    <div className="grid sm:grid-cols-2 gap-2">
      {d.projects.data.map(p => (
        <div key={p.id} className="cc-panel p-3">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-medium truncate">{p.name}</span>
            <span className="ml-auto text-[10px] uppercase tracking-wider" style={{ color: statusColor[p.status] }}>{p.status}</span>
          </div>
          <div className="h-[5px] rounded-full mt-2.5" style={{ background: 'var(--cc-card)' }}>
            <div className="h-full rounded-full" style={{ width: `${p.progress}%`, background: 'linear-gradient(90deg,#037a7a,#01dcd8)' }} />
          </div>
          {p.nextStep && <div className="text-[11px] mt-2 truncate" style={{ color: 'var(--cc-text-3)' }}>Next: {p.nextStep}</div>}
        </div>
      ))}
      {!d.projects.live && <div className="sm:col-span-2 flex justify-end"><SourceTag source="builderpulse" live={false} setup={d.projects.setup} /></div>}
    </div>
  );
}
