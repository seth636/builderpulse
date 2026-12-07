import type { BusinessId, OverviewData, Sourced } from './types';
import { getBusiness, REAL_BUSINESSES } from './businesses';
import * as S from './sample';
import { fetchCalendar, fetchClickUpTasks, fetchFeed, fetchHbmAds, fetchPipeline, fetchRevenue, fetchSocial, fetchWeather } from './sources';
import { getClientRows, getDecisions, getPriorities, getProjects } from './db';

function src<T>(source: Sourced<T>['source'], live: T | null | undefined, sample: T, setup: string, link?: string): Sourced<T> {
  return live != null ? { source, live: true, data: live, link } : { source, live: false, data: sample, setup, link };
}

async function revenueFor(b: BusinessId) {
  if (b !== 'all') return fetchRevenue(b);
  const parts = await Promise.all(REAL_BUSINESSES.map(x => fetchRevenue(x.id)));
  const live = parts.filter(Boolean) as NonNullable<(typeof parts)[number]>[];
  if (!live.length) return null;
  const len = Math.max(...live.map(p => p.daily.length));
  return {
    mtd: live.reduce((s, p) => s + p.mtd, 0),
    today: live.reduce((s, p) => s + p.today, 0),
    lastMonthSamePoint: live.reduce((s, p) => s + p.lastMonthSamePoint, 0),
    openInvoices: live.reduce((s, p) => s + p.openInvoices, 0),
    openInvoiceCount: live.reduce((s, p) => s + p.openInvoiceCount, 0),
    daily: Array.from({ length: len }, (_, i) => ({ label: String(i + 1), value: live.reduce((s, p) => s + (p.daily[i]?.value ?? 0), 0) })),
    currency: live[0].currency,
  };
}

export async function getOverview(businessId: BusinessId): Promise<OverviewData> {
  const b = getBusiness(businessId);
  const id = b.id;

  const [revenue, perBiz, tasks, ads, social, weather, calendar, feed, decisions, projects, priorities, clients, pipeline] = await Promise.all([
    revenueFor(id),
    id === 'all' ? Promise.all(REAL_BUSINESSES.map(async x => ({ name: x.short, value: (await fetchRevenue(x.id))?.mtd ?? null }))) : null,
    fetchClickUpTasks(id),
    b.panels.ads ? fetchHbmAds() : null,
    b.panels.social ? fetchSocial() : null,
    fetchWeather(),
    fetchCalendar(),
    fetchFeed(),
    getDecisions(id),
    getProjects(id),
    getPriorities(id),
    b.panels.clients ? getClientRows() : null,
    b.panels.pipeline ? fetchPipeline() : null,
  ]);

  const perBizLive = perBiz && perBiz.some(p => p.value != null) ? perBiz.map(p => ({ name: p.name, value: p.value ?? 0 })) : null;
  const feedFiltered = feed && id !== 'all' ? feed.filter(f => !f.business || f.business === id) : feed;

  return {
    business: id,
    generatedAt: new Date().toISOString(),
    revenue: src('stripe', revenue, S.sampleRevenue(id), 'Add STRIPE_SECRET_KEY_' + (id === 'all' ? 'HBM' : id.toUpperCase()), 'https://dashboard.stripe.com/'),
    revenueByBusiness: src(
      'stripe',
      perBizLive,
      REAL_BUSINESSES.map(x => ({ name: x.short, value: S.sampleRevenue(x.id).mtd })),
      'Add a Stripe key per business',
    ),
    tasks: src('clickup', tasks, S.sampleTasks(id), 'Add CLICKUP_API_TOKEN and CLICKUP_TEAM_ID', 'https://app.clickup.com/'),
    ads: b.panels.ads ? src('meta', ads, S.sampleAds(), 'Add META_HBM_AD_ACCOUNT_ID', ads?.accountUrl ?? 'https://adsmanager.facebook.com/') : null,
    social: b.panels.social ? src('instagram', social, S.sampleSocial(), 'Add META_IG_USER_ID, META_FB_PAGE_ID, YOUTUBE_CHANNEL_ID') : null,
    weather: src('weather', weather, S.sampleWeather(), 'Open-Meteo unreachable'),
    calendar: src('calendar', calendar, S.sampleCalendar(), 'Add GOOGLE_CALENDAR_REFRESH_TOKEN', 'https://calendar.google.com/'),
    feed: src('grok', feedFiltered, S.sampleFeed().filter(f => id === 'all' || f.business === id), 'Add SLACK_BOT_TOKEN + channel IDs'),
    decisions: src('builderpulse', decisions && decisions.length ? decisions : null, S.sampleDecisions(id), 'No decisions yet. Grok and Claude add them through /api/command/decisions'),
    projects: src('builderpulse', projects && projects.length ? projects : null, S.sampleProjects(id), 'Add projects on the Projects page'),
    priorities: src('builderpulse', priorities && priorities.length ? priorities : null, S.samplePriorities(id), 'Add priorities on the Overview'),
    clients: b.panels.clients ? src('ghl', clients, S.sampleClients(), 'Clients load from BuilderPulse') : null,
    pipeline: b.panels.pipeline ? src('ghl', pipeline, S.samplePipeline(), 'Add HBM_GHL_API_KEY, HBM_GHL_LOCATION_ID, HBM_GHL_PIPELINE_ID', 'https://app.gohighlevel.com/') : null,
  };
}
