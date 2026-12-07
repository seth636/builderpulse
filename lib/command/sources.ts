/**
 * External source adapters for the Command Center.
 * Each returns live data when its env vars are set, otherwise null
 * (the caller falls back to labelled sample data).
 * Setup for every source: docs/command-center/SETUP.md
 */
import type {
  AdsData, BusinessId, CalendarEvent, FeedItem, RevenueData, SocialProfile, TaskItem, TaskStats, WeatherData,
} from './types';
import { envKey } from './businesses';

type RealBusiness = Exclude<BusinessId, 'all'>;
const DAY = 86400000;
const TZ = 'America/Vancouver';

async function getJson(url: string, init: RequestInit = {}, timeoutMs = 8000): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, next: { revalidate: 300 } } as RequestInit);
    if (!res.ok) throw new Error(`${res.status} ${url.split('?')[0]}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

function shortDate(d: Date) {
  return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: TZ });
}

function tzOffsetMin(d: Date) {
  const local = new Date(d.toLocaleString('en-US', { timeZone: TZ }));
  const utc = new Date(d.toLocaleString('en-US', { timeZone: 'UTC' }));
  return (local.getTime() - utc.getTime()) / 60000; // e.g. -480 in winter
}

export function localParts(d: Date) {
  const [y, m, day] = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(d).split('-').map(Number);
  return { y, m, day };
}

/** Midnight in Vancouver for the given y/m/d, as a real instant. */
function localMidnight(y: number, m: number, day: number) {
  const utcMidnight = Date.UTC(y, m - 1, day);
  return new Date(utcMidnight - tzOffsetMin(new Date(utcMidnight + 12 * 3600000)) * 60000);
}

export function startOfDayLocal(d: Date) {
  const { y, m, day } = localParts(d);
  return localMidnight(y, m, day);
}

/* ── Weather: Open-Meteo, no key needed ──────────────────────────────── */

const WMO: Record<number, string> = {
  0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog',
  51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
  66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
  80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm',
  96: 'Thunderstorm', 99: 'Thunderstorm',
};

export async function fetchWeather(): Promise<WeatherData | null> {
  try {
    const j = await getJson(
      'https://api.open-meteo.com/v1/forecast?latitude=49.888&longitude=-119.496' +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=America%2FVancouver&forecast_days=6',
    );
    const c = j.current;
    return {
      tempC: Math.round(c.temperature_2m),
      feelsC: Math.round(c.apparent_temperature),
      code: c.weather_code,
      label: WMO[c.weather_code] ?? '',
      high: Math.round(j.daily.temperature_2m_max[0]),
      low: Math.round(j.daily.temperature_2m_min[0]),
      windKmh: Math.round(c.wind_speed_10m),
      humidity: Math.round(c.relative_humidity_2m),
      days: j.daily.time.slice(1).map((t: string, i: number) => ({
        day: new Date(t + 'T12:00:00').toLocaleDateString('en-CA', { weekday: 'short' }),
        code: j.daily.weather_code[i + 1],
        label: WMO[j.daily.weather_code[i + 1]] ?? '',
        high: Math.round(j.daily.temperature_2m_max[i + 1]),
        low: Math.round(j.daily.temperature_2m_min[i + 1]),
      })),
    };
  } catch (e) {
    console.error('[command] weather', e);
    return null;
  }
}

/* ── Stripe: STRIPE_SECRET_KEY_<BUSINESS> (restricted read key is enough) ── */

export function stripeKey(business: RealBusiness): string | undefined {
  return process.env[`STRIPE_SECRET_KEY_${envKey(business)}`] || (business === 'hbm' ? process.env.STRIPE_SECRET_KEY : undefined);
}

async function stripeList(key: string, path: string, params: Record<string, string>, maxPages = 10) {
  const out: any[] = [];
  let starting_after: string | undefined;
  for (let p = 0; p < maxPages; p++) {
    const qs = new URLSearchParams({ limit: '100', ...params, ...(starting_after ? { starting_after } : {}) });
    const j = await getJson(`https://api.stripe.com/v1/${path}?${qs}`, { headers: { Authorization: `Bearer ${key}` } });
    out.push(...j.data);
    if (!j.has_more) break;
    starting_after = j.data[j.data.length - 1]?.id;
  }
  return out;
}

export async function fetchRevenue(business: RealBusiness): Promise<RevenueData | null> {
  const key = stripeKey(business);
  if (!key) return null;
  try {
    const now = new Date();
    const { y, m, day } = localParts(now);
    const monthStart = localMidnight(y, m, 1);
    const lastMonthStart = localMidnight(m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1, 1);
    const lastMonthSamePoint = new Date(lastMonthStart.getTime() + (now.getTime() - monthStart.getTime()));

    const [charges, invoices] = await Promise.all([
      stripeList(key, 'charges', { 'created[gte]': String(Math.floor(lastMonthStart.getTime() / 1000)) }),
      stripeList(key, 'invoices', { status: 'open' }, 3),
    ]);
    const paid = charges.filter(c => c.status === 'succeeded' && c.paid);
    const net = (c: any) => (c.amount - (c.amount_refunded || 0)) / 100;

    const daily = Array.from({ length: day }, (_, i) => ({ label: String(i + 1), value: 0 }));
    let mtd = 0;
    let last = 0;
    for (const c of paid) {
      const d = new Date(c.created * 1000);
      if (d >= monthStart) {
        mtd += net(c);
        daily[localParts(d).day - 1].value += net(c);
      } else if (d < lastMonthSamePoint) {
        last += net(c);
      }
    }
    return {
      mtd: Math.round(mtd),
      today: Math.round(daily[daily.length - 1]?.value ?? 0),
      lastMonthSamePoint: Math.round(last),
      openInvoices: Math.round(invoices.reduce((s, i) => s + i.amount_remaining / 100, 0)),
      openInvoiceCount: invoices.length,
      daily: daily.map(d => ({ ...d, value: Math.round(d.value) })),
      currency: (paid[0]?.currency || 'cad').toUpperCase(),
    };
  } catch (e) {
    console.error('[command] stripe', business, e);
    return null;
  }
}

/* ── ClickUp: CLICKUP_API_TOKEN, CLICKUP_TEAM_ID, CLICKUP_USER_ID,
      CLICKUP_SPACES_<BUSINESS>=id,id (optional filter) ─────────────────── */

const DECISION_RE = /decision|approve|approval|review|sign.?off|seth/i;

export async function fetchClickUpTasks(business: BusinessId): Promise<TaskStats | null> {
  const token = process.env.CLICKUP_API_TOKEN;
  const team = process.env.CLICKUP_TEAM_ID;
  if (!token || !team) return null;
  try {
    const user = process.env.CLICKUP_USER_ID;
    const spaces =
      business === 'all'
        ? []
        : (process.env[`CLICKUP_SPACES_${envKey(business)}`] || '').split(',').map(s => s.trim()).filter(Boolean);
    if (business !== 'all' && business !== 'hbm' && spaces.length === 0) return null;

    const since = Date.now() - 56 * DAY;
    const tasks: any[] = [];
    for (let page = 0; page < 15; page++) {
      const qs = new URLSearchParams({
        page: String(page), include_closed: 'true', subtasks: 'true', date_updated_gt: String(since),
      });
      if (user) qs.append('assignees[]', user);
      spaces.forEach(s => qs.append('space_ids[]', s));
      const j = await getJson(`https://api.clickup.com/api/v2/team/${team}/task?${qs}`, { headers: { Authorization: token } });
      tasks.push(...(j.tasks || []));
      if (j.last_page || (j.tasks || []).length < 100) break;
    }

    const now = Date.now();
    const today0 = startOfDayLocal(new Date()).getTime();
    const isClosed = (t: any) => t.status?.type === 'closed' || t.status?.type === 'done' || !!t.date_done;
    const doneAt = (t: any) => Number(t.date_done || t.date_closed || 0);

    const open = tasks.filter(t => !isClosed(t));
    const overdueTasks = open.filter(t => t.due_date && Number(t.due_date) < today0);
    const dueToday = open.filter(t => t.due_date && Number(t.due_date) >= today0 && Number(t.due_date) < today0 + DAY);
    const needsDecision = open.filter(
      t => DECISION_RE.test(t.status?.status || '') || (t.tags || []).some((g: any) => DECISION_RE.test(g.name)),
    );

    const countOverdueAt = (ts: number) =>
      tasks.filter(t => t.due_date && Number(t.due_date) < ts && (!isClosed(t) || doneAt(t) > ts)).length;

    const daily = Array.from({ length: 14 }, (_, i) => {
      const start = today0 - (13 - i) * DAY;
      return {
        label: shortDate(new Date(start + DAY / 2)),
        completed: tasks.filter(t => doneAt(t) >= start && doneAt(t) < start + DAY).length,
        overdue: countOverdueAt(start + DAY),
      };
    });

    const dow = (new Date(today0).getDay() + 6) % 7; // Monday = 0
    const thisWeek = today0 - dow * DAY;
    const weekly = Array.from({ length: 8 }, (_, i) => {
      const start = thisWeek - (7 - i) * 7 * DAY;
      return {
        label: shortDate(new Date(start)),
        completed: tasks.filter(t => doneAt(t) >= start && doneAt(t) < start + 7 * DAY).length,
        overdue: countOverdueAt(Math.min(start + 7 * DAY, now)),
      };
    });

    const toItem = (t: any): TaskItem => ({
      id: t.id,
      name: t.name,
      url: t.url,
      list: t.list?.name,
      due: t.due_date ? new Date(Number(t.due_date)).toISOString() : undefined,
      daysOverdue: t.due_date ? Math.max(0, Math.floor((today0 - Number(t.due_date)) / DAY) + 1) : undefined,
      client: t.folder?.name && t.folder.name !== 'hidden' ? t.folder.name : t.list?.name,
    });

    return {
      completedLastWeek: weekly[6].completed,
      completedWeekBefore: weekly[5].completed,
      overdue: overdueTasks.length,
      open: open.length,
      dueToday: dueToday.length,
      needsDecision: needsDecision.length,
      daily,
      weekly,
      overdueList: overdueTasks
        .sort((a, b) => Number(a.due_date) - Number(b.due_date))
        .slice(0, 12)
        .map(toItem),
    };
  } catch (e) {
    console.error('[command] clickup', e);
    return null;
  }
}

/* ── Meta: META_ACCESS_TOKEN (already used by BuilderPulse),
      META_HBM_AD_ACCOUNT_ID, META_IG_USER_ID, META_FB_PAGE_ID, META_PAGE_TOKEN ── */

const GRAPH = 'https://graph.facebook.com/v19.0';

export async function fetchHbmAds(): Promise<AdsData | null> {
  const token = process.env.META_ACCESS_TOKEN;
  const act = process.env.META_HBM_AD_ACCOUNT_ID;
  if (!token || !act) return null;
  const actId = act.startsWith('act_') ? act : `act_${act}`;
  try {
    const range = (from: number, to: number) => JSON.stringify({
      since: new Date(Date.now() - from * DAY).toISOString().slice(0, 10),
      until: new Date(Date.now() - to * DAY).toISOString().slice(0, 10),
    });
    const leadsOf = (row: any) =>
      Number((row.actions || []).find((a: any) => a.action_type === 'lead' || a.action_type === 'onsite_conversion.lead_grouped')?.value || 0);
    const q = (tr: string, inc?: string) =>
      `${GRAPH}/${actId}/insights?${new URLSearchParams({
        access_token: token, fields: 'spend,impressions,clicks,ctr,actions,date_start', time_range: tr, ...(inc ? { time_increment: inc } : {}), limit: '100',
      })}`;
    const [cur, prev] = await Promise.all([getJson(q(range(30, 1), '1')), getJson(q(range(60, 31)))]);
    const rows: any[] = cur.data || [];
    const daily = rows.map(r => ({ label: shortDate(new Date(r.date_start + 'T12:00:00')), spend: Number(r.spend || 0), leads: leadsOf(r) }));
    const spend30 = daily.reduce((s, d) => s + d.spend, 0);
    const leads30 = daily.reduce((s, d) => s + d.leads, 0);
    const clicks = rows.reduce((s, r) => s + Number(r.clicks || 0), 0);
    const imps = rows.reduce((s, r) => s + Number(r.impressions || 0), 0);
    const p = prev.data?.[0] || {};
    return {
      spend30: Math.round(spend30), leads30, cpl30: leads30 ? spend30 / leads30 : 0, ctr30: imps ? (clicks / imps) * 100 : 0,
      spendPrev: Math.round(Number(p.spend || 0)), leadsPrev: leadsOf(p), daily,
      accountUrl: `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${actId.replace('act_', '')}`,
    };
  } catch (e) {
    console.error('[command] meta ads', e);
    return null;
  }
}

export async function fetchSocial(): Promise<SocialProfile[] | null> {
  const token = process.env.META_PAGE_TOKEN || process.env.META_ACCESS_TOKEN;
  const out: SocialProfile[] = [];
  const tasks: Promise<void>[] = [];

  const ig = process.env.META_IG_USER_ID;
  if (token && ig) {
    tasks.push((async () => {
      try {
        const [p, media] = await Promise.all([
          getJson(`${GRAPH}/${ig}?fields=username,followers_count&access_token=${token}`),
          getJson(`${GRAPH}/${ig}/media?fields=caption,like_count,comments_count,timestamp,permalink&limit=25&access_token=${token}`),
        ]);
        const recent = (media.data || []).filter((m: any) => Date.now() - Date.parse(m.timestamp) < 7 * DAY);
        const top = [...recent].sort((a: any, b: any) => b.like_count - a.like_count)[0];
        let reach7 = 0;
        try {
          const ins = await getJson(`${GRAPH}/${ig}/insights?metric=reach&period=day&since=${Math.floor((Date.now() - 7 * DAY) / 1000)}&until=${Math.floor(Date.now() / 1000)}&access_token=${token}`);
          reach7 = (ins.data?.[0]?.values || []).reduce((s: number, v: any) => s + (v.value || 0), 0);
        } catch { /* reach needs instagram_manage_insights */ }
        out.push({
          network: 'instagram', handle: '@' + p.username, followers: p.followers_count, followersDelta7: 0, reach7,
          posts7: recent.length, topPost: top?.caption?.slice(0, 60), url: `https://instagram.com/${p.username}`, trend: [],
        });
      } catch (e) { console.error('[command] instagram', e); }
    })());
  }

  const page = process.env.META_FB_PAGE_ID;
  if (token && page) {
    tasks.push((async () => {
      try {
        const p = await getJson(`${GRAPH}/${page}?fields=name,followers_count,fan_count,link&access_token=${token}`);
        const posts = await getJson(`${GRAPH}/${page}/posts?fields=message,created_time&limit=25&access_token=${token}`).catch(() => ({ data: [] }));
        const recent = (posts.data || []).filter((m: any) => Date.now() - Date.parse(m.created_time) < 7 * DAY);
        out.push({
          network: 'facebook', handle: p.name, followers: p.followers_count ?? p.fan_count ?? 0, followersDelta7: 0, reach7: 0,
          posts7: recent.length, topPost: recent[0]?.message?.slice(0, 60), url: p.link || `https://facebook.com/${page}`, trend: [],
        });
      } catch (e) { console.error('[command] facebook', e); }
    })());
  }

  const ytKey = process.env.YOUTUBE_API_KEY;
  const ytChan = process.env.YOUTUBE_CHANNEL_ID;
  if (ytKey && ytChan) {
    tasks.push((async () => {
      try {
        const j = await getJson(`https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${ytChan}&key=${ytKey}`);
        const ch = j.items?.[0];
        const vids = await getJson(
          `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${ytChan}&order=date&maxResults=5&type=video&key=${ytKey}`,
        ).catch(() => ({ items: [] }));
        const recent = (vids.items || []).filter((v: any) => Date.now() - Date.parse(v.snippet.publishedAt) < 7 * DAY);
        out.push({
          network: 'youtube', handle: ch.snippet.title, followers: Number(ch.statistics.subscriberCount), followersDelta7: 0,
          reach7: 0, posts7: recent.length, topPost: vids.items?.[0]?.snippet?.title, url: `https://youtube.com/channel/${ytChan}`, trend: [],
        });
      } catch (e) { console.error('[command] youtube', e); }
    })());
  }

  await Promise.all(tasks);
  return out.length ? out : null;
}

/* ── Google Calendar: GOOGLE_CLIENT_ID/SECRET (already set) +
      GOOGLE_CALENDAR_REFRESH_TOKEN, GOOGLE_CALENDAR_ID (default primary) ── */

export async function fetchCalendar(): Promise<CalendarEvent[] | null> {
  const refresh = process.env.GOOGLE_CALENDAR_REFRESH_TOKEN;
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  if (!refresh || !id || !secret) return null;
  try {
    const tok = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: 'refresh_token' }),
      cache: 'no-store',
    }).then(r => r.json());
    if (!tok.access_token) throw new Error('calendar token refresh failed');
    const start = startOfDayLocal(new Date());
    const end = new Date(start.getTime() + DAY);
    const cal = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID || 'primary');
    const j = await getJson(
      `https://www.googleapis.com/calendar/v3/calendars/${cal}/events?${new URLSearchParams({
        timeMin: start.toISOString(), timeMax: end.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '25',
      })}`,
      { headers: { Authorization: `Bearer ${tok.access_token}` }, cache: 'no-store' } as RequestInit,
    );
    return (j.items || [])
      .filter((e: any) => e.status !== 'cancelled')
      .map((e: any) => ({
        id: e.id,
        title: e.summary || '(no title)',
        start: e.start.dateTime || e.start.date,
        end: e.end.dateTime || e.end.date,
        allDay: !e.start.dateTime,
        location: e.location,
        link: e.hangoutLink || e.htmlLink,
      }));
  } catch (e) {
    console.error('[command] calendar', e);
    return null;
  }
}

/* ── Grokbot + Claude feeds via Slack: SLACK_BOT_TOKEN,
      GROK_SLACK_CHANNEL_ID, CLAUDE_SLACK_CHANNEL_ID,
      GROK_BOT_USER_ID / CLAUDE_BOT_USER_ID (optional author filters) ─────── */

async function slackHistory(channel: string, limit = 30) {
  const token = process.env.SLACK_BOT_TOKEN;
  if (!token) return null;
  const j = await getJson(`https://slack.com/api/conversations.history?channel=${channel}&limit=${limit}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  } as RequestInit);
  if (!j.ok) throw new Error('slack ' + j.error);
  return j.messages as any[];
}

function classify(text: string): FeedItem['kind'] {
  if (/decision|your call|approve|needs you|\?$/im.test(text)) return 'decision';
  if (/late|overdue|down \d|alert|failed|error/i.test(text)) return 'alert';
  if (/done|shipped|posted|sent|completed|drafted/i.test(text)) return 'done';
  return 'update';
}

export async function fetchFeed(): Promise<FeedItem[] | null> {
  const grokCh = process.env.GROK_SLACK_CHANNEL_ID;
  const claudeCh = process.env.CLAUDE_SLACK_CHANNEL_ID;
  if (!process.env.SLACK_BOT_TOKEN || (!grokCh && !claudeCh)) return null;
  try {
    const team = process.env.SLACK_TEAM_DOMAIN;
    const load = async (ch: string | undefined, from: 'grok' | 'claude', author?: string) => {
      if (!ch) return [];
      const msgs = (await slackHistory(ch)) || [];
      return msgs
        .filter(m => m.text && (!author || m.user === author || m.bot_id === author))
        .map<FeedItem>(m => ({
          id: `${from}-${m.ts}`,
          from,
          at: new Date(Number(m.ts) * 1000).toISOString(),
          text: String(m.text).replace(/<[^>|]+\|([^>]+)>/g, '$1').replace(/<([^>]+)>/g, '$1').slice(0, 400),
          kind: classify(m.text),
          url: team ? `https://${team}.slack.com/archives/${ch}/p${String(m.ts).replace('.', '')}` : undefined,
        }));
    };
    const [g, c] = await Promise.all([
      load(grokCh, 'grok', process.env.GROK_BOT_USER_ID),
      load(claudeCh, 'claude', process.env.CLAUDE_BOT_USER_ID),
    ]);
    return [...g, ...c].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40);
  } catch (e) {
    console.error('[command] slack feed', e);
    return null;
  }
}

/* ── HBM's own sales pipeline in GoHighLevel: HBM_GHL_API_KEY (private
      integration token), HBM_GHL_LOCATION_ID, HBM_GHL_PIPELINE_ID ───────── */

export async function fetchPipeline(): Promise<{ stage: string; count: number; value: number }[] | null> {
  const key = process.env.HBM_GHL_API_KEY;
  const loc = process.env.HBM_GHL_LOCATION_ID;
  const pipe = process.env.HBM_GHL_PIPELINE_ID;
  if (!key || !loc || !pipe) return null;
  try {
    const headers = { Authorization: `Bearer ${key}`, Version: '2021-07-28' };
    const base = 'https://services.leadconnectorhq.com/opportunities';
    const [pipes, opps] = await Promise.all([
      getJson(`${base}/pipelines?locationId=${loc}`, { headers }),
      getJson(`${base}/search?location_id=${loc}&pipeline_id=${pipe}&status=open&limit=100`, { headers }),
    ]);
    const stages: any[] = (pipes.pipelines || []).find((p: any) => p.id === pipe)?.stages || [];
    return stages.map(s => {
      const inStage = (opps.opportunities || []).filter((o: any) => o.pipelineStageId === s.id);
      return { stage: s.name, count: inStage.length, value: Math.round(inStage.reduce((a: number, o: any) => a + (o.monetaryValue || 0), 0)) };
    });
  } catch (e) {
    console.error('[command] ghl pipeline', e);
    return null;
  }
}
