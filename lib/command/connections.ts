/** What each source needs. Drives the Setup page; the same list lives in docs/command-center/SETUP.md. */
export const CONNECTIONS: { name: string; what: string; vars: string[]; optional?: string[] }[] = [
  { name: 'Stripe', what: 'Revenue MTD, today, open invoices', vars: ['STRIPE_SECRET_KEY_HBM'], optional: ['STRIPE_SECRET_KEY_CHECKPOINT', 'STRIPE_SECRET_KEY_WORKS', 'STRIPE_SECRET_KEY_PERSONAL'] },
  { name: 'ClickUp', what: 'Done last week, overdue daily and weekly', vars: ['CLICKUP_API_TOKEN', 'CLICKUP_TEAM_ID'], optional: ['CLICKUP_USER_ID', 'CLICKUP_SPACES_HBM', 'CLICKUP_SPACES_CHECKPOINT', 'CLICKUP_SPACES_WORKS', 'CLICKUP_SPACES_PERSONAL'] },
  { name: 'HBM Meta ads', what: 'Spend, leads, CPL for HBM itself', vars: ['META_ACCESS_TOKEN', 'META_HBM_AD_ACCOUNT_ID'] },
  { name: 'Instagram + Facebook', what: 'Seth Van Daele followers, posts, reach', vars: ['META_IG_USER_ID', 'META_FB_PAGE_ID'], optional: ['META_PAGE_TOKEN'] },
  { name: 'YouTube', what: 'Subscribers and latest video', vars: ['YOUTUBE_API_KEY', 'YOUTUBE_CHANNEL_ID'] },
  { name: 'Google Calendar', what: "Today's events", vars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_CALENDAR_REFRESH_TOKEN'], optional: ['GOOGLE_CALENDAR_ID'] },
  { name: 'HBM pipeline (GHL)', what: 'Open deals by stage', vars: ['HBM_GHL_API_KEY', 'HBM_GHL_LOCATION_ID', 'HBM_GHL_PIPELINE_ID'] },
  { name: 'Grokbot (Slack)', what: 'Feed in, decisions out', vars: ['SLACK_BOT_TOKEN', 'GROK_SLACK_CHANNEL_ID'], optional: ['GROK_BOT_USER_ID', 'GROK_WEBHOOK_URL', 'SLACK_TEAM_DOMAIN'] },
  { name: 'Claude', what: 'Replies to decisions and notes, feed in', vars: ['ANTHROPIC_API_KEY'], optional: ['CLAUDE_SLACK_CHANNEL_ID', 'CLAUDE_BOT_USER_ID', 'CLAUDE_WEBHOOK_URL', 'COMMAND_CLAUDE_MODEL'] },
  { name: 'Bot access', what: 'Lets Grok and Claude raise decisions', vars: ['COMMAND_API_TOKEN'], optional: ['COMMAND_OWNER_EMAIL', 'COMMAND_WEBHOOK_SECRET'] },
  { name: 'Weather', what: 'Kelowna, from Open-Meteo', vars: [] },
];
