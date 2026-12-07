/**
 * Sample data. Used only when a source is not connected yet, and always
 * labelled "Sample" on screen. Deterministic so server and client match.
 */
import type {
  AdsData, BusinessId, CalendarEvent, ClientDetail, ClientRow, Decision, FeedItem,
  Priority, Project, RevenueData, SocialProfile, TaskStats, WeatherData,
} from './types';
import { startOfDayLocal } from './sources';

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function hash(str: string) {
  let h = 7;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h) + 1;
}

const DAY = 86400000;
const shortDate = (d: Date) => d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'America/Vancouver' });

const SCALE: Record<BusinessId, number> = { all: 1.6, hbm: 1, checkpoint: 0.35, works: 0.22, personal: 0.08 };

export function sampleRevenue(business: BusinessId): RevenueData {
  const r = rng(hash('rev' + business));
  const now = new Date();
  const day = now.getDate();
  const base = 2600 * SCALE[business];
  const daily = Array.from({ length: day }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), i + 1);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const spike = r() > 0.85 ? 2.6 : 1;
    return { label: String(i + 1), value: Math.round(base * (weekend ? 0.3 : 0.7 + r() * 0.8) * spike) };
  });
  const mtd = daily.reduce((s, p) => s + p.value, 0);
  return {
    mtd,
    today: daily[daily.length - 1]?.value ?? 0,
    lastMonthSamePoint: Math.round(mtd * (0.82 + r() * 0.3)),
    openInvoices: Math.round(base * 3.4),
    openInvoiceCount: 3 + Math.floor(r() * 4),
    daily,
    currency: 'CAD',
  };
}

export function sampleTasks(business: BusinessId): TaskStats {
  const r = rng(hash('tasks' + business));
  const s = SCALE[business];
  const now = Date.now();
  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now - (13 - i) * DAY);
    return { label: shortDate(d), completed: Math.round((4 + r() * 9) * s), overdue: Math.round((1 + r() * 5) * s) };
  });
  const weekly = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(now - (7 - i) * 7 * DAY);
    return { label: shortDate(d), completed: Math.round((28 + r() * 30) * s), overdue: Math.round((5 + r() * 12) * s) };
  });
  const names = [
    ['Approve Marnella spring campaign creative', 'Marnella Homes'],
    ['Review Jack App landing page copy', 'Jack App'],
    ['Send Q1 report to Kellermen', 'Kellermen'],
    ['Sign off on GHL nurture rebuild', 'HBM'],
    ['Pick photographer for showhome shoot', 'Marnella Homes'],
  ];
  return {
    completedLastWeek: weekly[6].completed,
    completedWeekBefore: weekly[5].completed,
    overdue: Math.round(9 * s) || 1,
    open: Math.round(46 * s) || 3,
    dueToday: Math.round(6 * s) || 1,
    needsDecision: Math.round(4 * s) || 1,
    daily,
    weekly,
    overdueList: names.slice(0, Math.max(2, Math.round(5 * Math.min(1, s)))).map(([name, client], i) => ({
      id: `sample-${i}`,
      name,
      client,
      list: 'Client Delivery',
      daysOverdue: 1 + Math.floor(r() * 6),
    })),
  };
}

export function sampleAds(): AdsData {
  const r = rng(hash('ads'));
  const now = Date.now();
  const daily = Array.from({ length: 30 }, (_, i) => ({
    label: shortDate(new Date(now - (29 - i) * DAY)),
    spend: Math.round(60 + r() * 50),
    leads: Math.round(1 + r() * 4),
  }));
  const spend30 = daily.reduce((a, d) => a + d.spend, 0);
  const leads30 = daily.reduce((a, d) => a + d.leads, 0);
  return {
    spend30, leads30, cpl30: spend30 / Math.max(1, leads30), ctr30: 1.42,
    spendPrev: Math.round(spend30 * 0.93), leadsPrev: Math.round(leads30 * 0.84), daily,
  };
}

export function sampleSocial(): SocialProfile[] {
  const r = rng(hash('social'));
  const trend = (base: number) => Array.from({ length: 14 }, (_, i) => Math.round(base + i * base * 0.002 + r() * base * 0.004));
  return [
    { network: 'instagram', handle: '@sethvandaele', followers: 4812, followersDelta7: 63, reach7: 21400, posts7: 5, topPost: 'Why builders lose leads after 5pm', url: 'https://instagram.com/sethvandaele', trend: trend(4750) },
    { network: 'facebook', handle: 'Seth Van Daele', followers: 2290, followersDelta7: 12, reach7: 8700, posts7: 3, topPost: 'Showhome open house playbook', url: 'https://facebook.com/', trend: trend(2270) },
    { network: 'youtube', handle: 'Seth Van Daele', followers: 1184, followersDelta7: 28, reach7: 6350, posts7: 1, topPost: 'Home builder ads teardown', url: 'https://youtube.com/', trend: trend(1150) },
  ];
}

export function sampleWeather(): WeatherData {
  return {
    tempC: -2, feelsC: -6, code: 3, label: 'Overcast', high: 1, low: -5, windKmh: 9, humidity: 81,
    days: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => ({ day, code: [3, 71, 2, 1, 3][i], label: '', high: [1, 0, 2, 3, 1][i], low: [-5, -6, -4, -3, -4][i] })),
  };
}

export function sampleCalendar(): CalendarEvent[] {
  const midnight = startOfDayLocal(new Date()).getTime(); // Kelowna time
  const at = (h: number, m = 0) => new Date(midnight + (h * 60 + m) * 60000).toISOString();
  return [
    { id: 's1', title: 'Deep work: Q1 offer', start: at(7, 30), end: at(9) },
    { id: 's2', title: 'HBM team huddle', start: at(9, 15), end: at(9, 45) },
    { id: 's3', title: 'Marnella Homes monthly review', start: at(11), end: at(12) },
    { id: 's4', title: 'Sales call: Okanagan builder', start: at(13, 30), end: at(14) },
    { id: 's5', title: 'CheckPoint ops sync', start: at(15), end: at(15, 30) },
  ];
}

export function sampleFeed(): FeedItem[] {
  const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
  return [
    { id: 'f1', from: 'grok', at: ago(0.5), business: 'hbm', kind: 'decision', text: 'Marnella CPL up 31% this week. Recommend pausing the "Spring Showhome" ad set and moving budget to retargeting. Needs your call.' },
    { id: 'f2', from: 'claude', at: ago(1.2), business: 'hbm', kind: 'update', text: 'Posted status updates on 7 ClickUp tasks from the Jack App call. 2 tasks have no owner.' },
    { id: 'f3', from: 'grok', at: ago(3), business: 'checkpoint', kind: 'alert', text: 'CheckPoint invoice #1042 is 14 days late.' },
    { id: 'f4', from: 'claude', at: ago(5), business: 'hbm', kind: 'done', text: 'Drafted November reports for 6 clients. Waiting on review.' },
    { id: 'f5', from: 'grok', at: ago(9), business: 'personal', kind: 'update', text: 'Instagram reel "Leads after 5pm" is your best post this month (9.2k reach).' },
    { id: 'f6', from: 'claude', at: ago(20), business: 'works', kind: 'update', text: 'The Works Okanagan: 3 new booking inquiries in Gmail, none answered.' },
  ];
}

export function sampleDecisions(business: BusinessId): Decision[] {
  const due = (d: number) => new Date(Date.now() + d * DAY).toISOString();
  const all: Decision[] = [
    { id: -1, business: 'hbm', clientSlug: 'marnella-homes', title: 'Pause Marnella "Spring Showhome" ad set?', context: 'CPL went from $48 to $63 in 7 days. Retargeting is at $31.', options: ['Pause and move budget', 'Give it 7 more days', 'Refresh creative'], raisedBy: 'grok', urgency: 'high', due: due(0), status: 'open', sample: true },
    { id: -2, business: 'hbm', clientSlug: 'jack-app', title: 'Jack App: launch landing page v2 this week?', context: 'Copy is approved. Design has 2 open comments.', options: ['Launch Thursday', 'Wait for design fixes'], raisedBy: 'claude', urgency: 'normal', due: due(2), status: 'open', sample: true },
    { id: -3, business: 'hbm', title: 'Hire a second media buyer in January?', context: 'Ad accounts per buyer is 14. Target is 10.', options: ['Post the role', 'Contract first', 'Not yet'], raisedBy: 'claude', urgency: 'normal', due: due(5), status: 'open', sample: true },
    { id: -4, business: 'checkpoint', title: 'Send CheckPoint late invoice to collections?', context: 'Invoice #1042, $2,400, 14 days late, 2 reminders sent.', options: ['Call them first', 'Send final notice', 'Collections'], raisedBy: 'grok', urgency: 'high', due: due(1), status: 'open', sample: true },
    { id: -5, business: 'works', title: 'The Works: open Sunday bookings for January?', options: ['Yes', 'No'], raisedBy: 'grok', urgency: 'low', due: due(7), status: 'open', sample: true },
    { id: -6, business: 'personal', title: 'Second Brain: move notes from Notion to Obsidian?', options: ['Move', 'Stay on Notion'], raisedBy: 'claude', urgency: 'low', status: 'open', sample: true },
  ];
  return business === 'all' ? all : all.filter(d => d.business === business);
}

export function sampleProjects(business: BusinessId): Project[] {
  const all: Project[] = [
    { id: -1, business: 'hbm', name: 'BuilderPulse', kind: 'internal', status: 'active', progress: 72, nextStep: 'Ship client portal v2' },
    { id: -2, business: 'hbm', name: 'Command Center', kind: 'internal', status: 'active', progress: 20, nextStep: 'Connect Stripe + ClickUp' },
    { id: -3, business: 'personal', name: 'Crap Chat', kind: 'side', status: 'active', progress: 35, nextStep: 'Record pilot episode' },
    { id: -4, business: 'personal', name: 'Second Brain', kind: 'side', status: 'active', progress: 55, nextStep: 'Decide Notion vs Obsidian' },
    { id: -5, business: 'checkpoint', name: 'CheckPoint booking flow', kind: 'internal', status: 'paused', progress: 40, nextStep: 'Waiting on payment provider' },
    { id: -6, business: 'works', name: 'The Works website refresh', kind: 'internal', status: 'idea', progress: 5, nextStep: 'Write the brief' },
  ];
  return business === 'all' ? all : all.filter(p => p.business === business);
}

export function samplePriorities(business: BusinessId): Priority[] {
  const all: Priority[] = [
    { id: -1, business: 'hbm', title: 'Close 2 new builder clients before Dec 20', horizon: 'week', done: false },
    { id: -2, business: 'hbm', title: 'Get every client CPL under $55', horizon: 'quarter', done: false },
    { id: -3, business: 'hbm', title: 'Clear overdue ClickUp tasks to zero', horizon: 'week', done: false },
    { id: -4, business: 'checkpoint', title: 'Collect all invoices over 30 days', horizon: 'week', done: false },
    { id: -5, business: 'personal', title: 'Post 3 reels this week', horizon: 'week', done: true },
  ];
  return business === 'all' ? all : all.filter(p => p.business === business);
}

const SAMPLE_CLIENTS: [string, string, string][] = [
  ['marnella-homes', 'Marnella Homes', 'growth'],
  ['jack-app', 'Jack App', 'essentials'],
  ['kellermen', 'Kellermen Homes', 'growth'],
  ['okanagan-custom', 'Okanagan Custom Builds', 'essentials'],
  ['ridgeview', 'Ridgeview Homes', 'premium'],
];

export function sampleClients(): ClientRow[] {
  return SAMPLE_CLIENTS.map(([slug, name, pkg]) => {
    const r = rng(hash(slug));
    const leads = Math.round(14 + r() * 40);
    const spend = Math.round(1200 + r() * 3200);
    return {
      slug, name, packageName: pkg, pm: 'Team',
      health: Math.round(52 + r() * 45),
      leads30: leads, leadsPrev30: Math.round(leads * (0.7 + r() * 0.6)),
      sessions30: Math.round(900 + r() * 4000), sessionsPrev30: Math.round(900 + r() * 4000),
      spend30: spend, cpl: spend / leads,
      openTasks: Math.round(4 + r() * 14), overdueTasks: Math.round(r() * 5),
      decisions: slug === 'marnella-homes' || slug === 'jack-app' ? 1 : 0,
      alerts: Math.round(r() * 2),
      leadTrend: Array.from({ length: 14 }, () => Math.round(r() * 4)),
      links: { builderpulse: `/client/${slug}`, ads: 'https://adsmanager.facebook.com/', ghl: 'https://app.gohighlevel.com/' },
    };
  });
}

export function sampleClientDetail(slug: string): ClientDetail | null {
  const row = sampleClients().find(c => c.slug === slug);
  if (!row) return null;
  const r = rng(hash('detail' + slug));
  const now = Date.now();
  return {
    ...row,
    leadsDaily: Array.from({ length: 30 }, (_, i) => ({
      label: shortDate(new Date(now - (29 - i) * DAY)),
      leads: Math.round(r() * 4),
      sessions: Math.round(60 + r() * 160),
    })),
    leadSources: [
      { name: 'Facebook Ads', value: 46 }, { name: 'Google Organic', value: 22 },
      { name: 'Website Form', value: 18 }, { name: 'Other', value: 14 },
    ],
    overdueList: sampleTasks('hbm').overdueList.filter(t => t.client === row.name),
    openList: [
      { id: 'o1', name: 'Build January promo ad set', list: 'Paid Ads' },
      { id: 'o2', name: 'Write 2 blog posts', list: 'SEO' },
      { id: 'o3', name: 'Update showhome hours on GBP', list: 'Local' },
    ],
    recentLeads: [
      { name: 'Jordan P.', source: 'Facebook Ads', date: new Date(now - DAY).toISOString(), status: 'New' },
      { name: 'Amrit S.', source: 'Website Form', date: new Date(now - 2 * DAY).toISOString(), status: 'Contacted' },
      { name: 'Kelly R.', source: 'Google Organic', date: new Date(now - 3 * DAY).toISOString(), status: 'Booked' },
    ],
    appointments30: Math.round(3 + r() * 8),
    calls30: Math.round(10 + r() * 30),
  };
}

export function samplePipeline() {
  return [
    { stage: 'New lead', count: 14, value: 0 },
    { stage: 'Discovery booked', count: 6, value: 0 },
    { stage: 'Proposal sent', count: 3, value: 13500 },
    { stage: 'Won (MTD)', count: 1, value: 4500 },
  ];
}
