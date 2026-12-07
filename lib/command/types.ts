export type BusinessId = 'all' | 'hbm' | 'checkpoint' | 'works' | 'personal';

export type SourceId =
  | 'stripe'
  | 'clickup'
  | 'meta'
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'ghl'
  | 'ga4'
  | 'calendar'
  | 'weather'
  | 'grok'
  | 'claude'
  | 'builderpulse';

/** Every number on screen carries where it came from and whether it is real. */
export interface Sourced<T> {
  source: SourceId;
  live: boolean;
  data: T;
  /** Shown when not live: what to connect. */
  setup?: string;
  link?: string;
}

export interface Point { label: string; value: number }

export interface RevenueData {
  mtd: number;
  today: number;
  lastMonthSamePoint: number;
  openInvoices: number;
  openInvoiceCount: number;
  daily: Point[]; // this month, one per day so far
  currency: string;
}

export interface TaskStats {
  completedLastWeek: number;
  completedWeekBefore: number;
  overdue: number;
  open: number;
  dueToday: number;
  needsDecision: number;
  daily: { label: string; completed: number; overdue: number }[]; // last 14 days
  weekly: { label: string; completed: number; overdue: number }[]; // last 8 weeks
  overdueList: TaskItem[];
}

export interface TaskItem {
  id: string;
  name: string;
  url?: string;
  list?: string;
  due?: string;
  daysOverdue?: number;
  client?: string;
}

export interface AdsData {
  spend30: number;
  leads30: number;
  cpl30: number;
  ctr30: number;
  spendPrev: number;
  leadsPrev: number;
  daily: { label: string; spend: number; leads: number }[];
  accountUrl?: string;
}

export interface SocialProfile {
  network: 'instagram' | 'facebook' | 'youtube';
  handle: string;
  followers: number;
  followersDelta7: number;
  reach7: number;
  posts7: number;
  topPost?: string;
  url: string;
  trend: number[];
}

export interface WeatherData {
  tempC: number;
  feelsC: number;
  code: number;
  label: string;
  high: number;
  low: number;
  windKmh: number;
  humidity: number;
  days: { day: string; code: number; label: string; high: number; low: number }[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO
  end: string;
  allDay?: boolean;
  location?: string;
  link?: string;
}

export interface FeedItem {
  id: string;
  from: 'grok' | 'claude';
  at: string; // ISO
  text: string;
  business?: Exclude<BusinessId, 'all'>;
  kind?: 'update' | 'decision' | 'alert' | 'done';
  url?: string;
}

export interface Decision {
  id: number;
  business: Exclude<BusinessId, 'all'>;
  clientSlug?: string | null;
  title: string;
  context?: string | null;
  options: string[];
  raisedBy: 'grok' | 'claude' | 'clickup' | 'seth';
  sourceUrl?: string | null;
  urgency: 'low' | 'normal' | 'high';
  due?: string | null;
  status: 'open' | 'decided' | 'dismissed';
  decision?: string | null;
  decidedAt?: string | null;
  claudeReply?: string | null;
  grokSentAt?: string | null;
  sample?: boolean;
}

export interface Project {
  id: number;
  business: Exclude<BusinessId, 'all'>;
  name: string;
  kind: 'client' | 'internal' | 'side';
  status: 'active' | 'paused' | 'shipped' | 'idea';
  progress: number;
  nextStep?: string | null;
  link?: string | null;
}

export interface Priority {
  id: number;
  business: Exclude<BusinessId, 'all'>;
  title: string;
  horizon: 'week' | 'quarter';
  done: boolean;
}

export interface ClientRow {
  slug: string;
  name: string;
  pm?: string | null;
  packageName: string;
  health: number | null;
  leads30: number;
  leadsPrev30: number;
  sessions30: number;
  sessionsPrev30: number;
  spend30: number;
  cpl: number | null;
  openTasks: number;
  overdueTasks: number;
  decisions: number;
  alerts: number;
  leadTrend: number[];
  links: { ads?: string; ghl?: string; website?: string; builderpulse: string; clickup?: string };
}

export interface ClientDetail extends ClientRow {
  leadsDaily: { label: string; leads: number; sessions: number }[];
  leadSources: { name: string; value: number }[];
  overdueList: TaskItem[];
  openList: TaskItem[];
  recentLeads: { name: string; source: string; date: string; status: string }[];
  appointments30: number;
  calls30: number;
}

export interface OverviewData {
  business: BusinessId;
  generatedAt: string;
  revenue: Sourced<RevenueData>;
  revenueByBusiness: Sourced<{ name: string; value: number }[]>;
  tasks: Sourced<TaskStats>;
  ads: Sourced<AdsData> | null;
  social: Sourced<SocialProfile[]> | null;
  weather: Sourced<WeatherData>;
  calendar: Sourced<CalendarEvent[]>;
  feed: Sourced<FeedItem[]>;
  decisions: Sourced<Decision[]>;
  projects: Sourced<Project[]>;
  priorities: Sourced<Priority[]>;
  clients: Sourced<ClientRow[]> | null;
  pipeline: Sourced<{ stage: string; count: number; value: number }[]> | null;
}
