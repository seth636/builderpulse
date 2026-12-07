import { PrismaClient } from '@prisma/client';
import type { BusinessId, ClientDetail, ClientRow, Decision, Priority, Project, TaskItem } from './types';

const g = globalThis as unknown as { __ccPrisma?: PrismaClient };
export const prisma = g.__ccPrisma ?? (g.__ccPrisma = new PrismaClient());

const DAY = 86400000;
const shortDate = (d: Date) => d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'America/Vancouver' });

function adsLink(act?: string | null) {
  if (!act) return undefined;
  return `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${act.replace('act_', '')}`;
}
function ghlLink(loc?: string | null) {
  return loc ? `https://app.gohighlevel.com/v2/location/${loc}/dashboard` : undefined;
}

/** HBM clients with 30-day leads, traffic, spend and task load. Null if the DB is unreachable or empty. */
export async function getClientRows(): Promise<ClientRow[] | null> {
  try {
    const clients = await prisma.client.findMany({ orderBy: { name: 'asc' } });
    if (!clients.length) return null;
    const ids = clients.map(c => c.id);
    const now = Date.now();
    const d30 = new Date(now - 30 * DAY);
    const d60 = new Date(now - 60 * DAY);
    const d14 = new Date(now - 14 * DAY);

    const [leads, sessions, spend, tasks, health, alerts, decisions] = await Promise.all([
      prisma.ghlLead.findMany({ where: { client_id: { in: ids }, created_date: { gte: d60 } }, select: { client_id: true, created_date: true } }),
      prisma.ga4Metric.findMany({ where: { client_id: { in: ids }, date: { gte: d60 } }, select: { client_id: true, date: true, sessions: true } }),
      prisma.metaAd.groupBy({ by: ['client_id'], where: { client_id: { in: ids }, date: { gte: d30 } }, _sum: { spend: true } }),
      prisma.clickUpTask.findMany({ where: { client_id: { in: ids }, status_type: { not: 'closed' } }, select: { client_id: true, due_date: true } }),
      prisma.clientHealthScore.findMany({ where: { client_id: { in: ids } }, orderBy: { calculated_at: 'desc' }, select: { client_id: true, score: true } }),
      prisma.anomalyAlert.groupBy({ by: ['client_id'], where: { client_id: { in: ids }, is_resolved: false }, _count: { id: true } }),
      prisma.commandDecision.groupBy({ by: ['client_slug'], where: { status: 'open', client_slug: { not: null } }, _count: { id: true } }).catch(() => []),
    ]);

    return clients.map(c => {
      const myLeads = leads.filter(l => l.client_id === c.id);
      const l30 = myLeads.filter(l => l.created_date >= d30).length;
      const lPrev = myLeads.length - l30;
      const mySess = sessions.filter(s => s.client_id === c.id);
      const s30 = mySess.filter(s => s.date >= d30).reduce((a, s) => a + s.sessions, 0);
      const sPrev = mySess.filter(s => s.date < d30).reduce((a, s) => a + s.sessions, 0);
      const sp = spend.find(s => s.client_id === c.id)?._sum.spend ?? 0;
      const myTasks = tasks.filter(t => t.client_id === c.id);
      const trend = Array.from({ length: 14 }, (_, i) => {
        const start = d14.getTime() + i * DAY;
        return myLeads.filter(l => l.created_date.getTime() >= start && l.created_date.getTime() < start + DAY).length;
      });
      return {
        slug: c.slug,
        name: c.name,
        pm: c.pm_name,
        packageName: c.package,
        health: health.find(h => h.client_id === c.id)?.score ?? null,
        leads30: l30,
        leadsPrev30: lPrev,
        sessions30: s30,
        sessionsPrev30: sPrev,
        spend30: Math.round(sp),
        cpl: l30 && sp ? sp / l30 : null,
        openTasks: myTasks.length,
        overdueTasks: myTasks.filter(t => t.due_date && t.due_date.getTime() < now).length,
        decisions: (decisions as any[]).find(d => d.client_slug === c.slug)?._count.id ?? 0,
        alerts: alerts.find(a => a.client_id === c.id)?._count.id ?? 0,
        leadTrend: trend,
        links: {
          builderpulse: `/client/${c.slug}`,
          ads: adsLink(c.meta_ad_account_id),
          ghl: ghlLink(c.ghl_location_id),
          website: c.website_url ?? undefined,
        },
      };
    });
  } catch (e) {
    console.error('[command] client rows', e);
    return null;
  }
}

export async function getClientDetail(slug: string): Promise<ClientDetail | null> {
  try {
    const rows = await getClientRows();
    const row = rows?.find(r => r.slug === slug);
    if (!row) return null;
    const c = await prisma.client.findUnique({ where: { slug } });
    if (!c) return null;
    const now = Date.now();
    const d30 = new Date(now - 30 * DAY);
    const [leads, sessions, tasks, appts, calls] = await Promise.all([
      prisma.ghlLead.findMany({ where: { client_id: c.id, created_date: { gte: d30 } }, orderBy: { created_date: 'desc' } }),
      prisma.ga4Metric.findMany({ where: { client_id: c.id, date: { gte: d30 } } }),
      prisma.clickUpTask.findMany({ where: { client_id: c.id, status_type: { not: 'closed' } }, orderBy: { due_date: 'asc' } }),
      prisma.ghlAppointment.count({ where: { client_id: c.id, appointment_date: { gte: d30 } } }),
      prisma.ghlCall.count({ where: { client_id: c.id, call_date: { gte: d30 } } }),
    ]);
    const leadsDaily = Array.from({ length: 30 }, (_, i) => {
      const start = d30.getTime() + i * DAY;
      const inDay = (t: Date) => t.getTime() >= start && t.getTime() < start + DAY;
      return {
        label: shortDate(new Date(start)),
        leads: leads.filter(l => inDay(l.created_date)).length,
        sessions: sessions.filter(s => inDay(s.date)).reduce((a, s) => a + s.sessions, 0),
      };
    });
    const sourceMap = new Map<string, number>();
    leads.forEach(l => sourceMap.set(l.source || 'Unknown', (sourceMap.get(l.source || 'Unknown') ?? 0) + 1));
    const sources = [...sourceMap.entries()].sort((a, b) => b[1] - a[1]);
    const top = sources.slice(0, 4).map(([name, value]) => ({ name, value }));
    const rest = sources.slice(4).reduce((a, [, v]) => a + v, 0);
    if (rest) top.push({ name: 'Other', value: rest });

    const toItem = (t: (typeof tasks)[number]): TaskItem => ({
      id: t.task_id,
      name: t.task_name,
      list: t.list_name ?? undefined,
      due: t.due_date?.toISOString(),
      daysOverdue: t.due_date ? Math.max(0, Math.ceil((now - t.due_date.getTime()) / DAY)) : undefined,
      url: `https://app.clickup.com/t/${t.task_id}`,
    });

    return {
      ...row,
      leadsDaily,
      leadSources: top,
      overdueList: tasks.filter(t => t.due_date && t.due_date.getTime() < now).map(toItem),
      openList: tasks.filter(t => !t.due_date || t.due_date.getTime() >= now).slice(0, 15).map(toItem),
      recentLeads: leads.slice(0, 8).map(l => ({ name: l.name, source: l.source || 'Unknown', date: l.created_date.toISOString(), status: l.status || 'New' })),
      appointments30: appts,
      calls30: calls,
    };
  } catch (e) {
    console.error('[command] client detail', e);
    return null;
  }
}

const biz = (b: BusinessId) => (b === 'all' ? {} : { business: b });

export function toDecision(d: any): Decision {
  return {
    id: d.id,
    business: d.business,
    clientSlug: d.client_slug,
    title: d.title,
    context: d.context,
    options: Array.isArray(d.options) ? d.options : [],
    raisedBy: d.raised_by,
    sourceUrl: d.source_url,
    urgency: d.urgency,
    due: d.due_date?.toISOString() ?? null,
    status: d.status,
    decision: d.decision,
    decidedAt: d.decided_at?.toISOString() ?? null,
    claudeReply: d.claude_reply,
    grokSentAt: d.grok_sent_at?.toISOString() ?? null,
  };
}

/** Returns null when the table is unreachable (not yet pushed), [] when empty. */
export async function getDecisions(b: BusinessId, status: 'open' | 'all' = 'open'): Promise<Decision[] | null> {
  try {
    const rows = await prisma.commandDecision.findMany({
      where: { ...biz(b), ...(status === 'open' ? { status: 'open' } : {}) },
      orderBy: [{ status: 'asc' }, { due_date: 'asc' }, { created_at: 'desc' }],
      take: 100,
    });
    return rows.map(toDecision);
  } catch (e) {
    console.error('[command] decisions', e);
    return null;
  }
}

export async function getProjects(b: BusinessId): Promise<Project[] | null> {
  try {
    const rows = await prisma.commandProject.findMany({ where: biz(b), orderBy: [{ sort: 'asc' }, { updated_at: 'desc' }] });
    return rows.map(p => ({
      id: p.id, business: p.business as Project['business'], name: p.name, kind: p.kind as Project['kind'],
      status: p.status as Project['status'], progress: p.progress, nextStep: p.next_step, link: p.link,
    }));
  } catch (e) {
    console.error('[command] projects', e);
    return null;
  }
}

export async function getPriorities(b: BusinessId): Promise<Priority[] | null> {
  try {
    const rows = await prisma.commandPriority.findMany({ where: biz(b), orderBy: [{ done: 'asc' }, { sort: 'asc' }] });
    return rows.map(p => ({
      id: p.id, business: p.business as Priority['business'], title: p.title, horizon: p.horizon as Priority['horizon'], done: p.done,
    }));
  } catch (e) {
    console.error('[command] priorities', e);
    return null;
  }
}
