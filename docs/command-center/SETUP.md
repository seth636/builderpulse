# Command Center setup

Open `/command` while logged in as an admin. Every card works today with sample data (marked **Sample** in amber). Add the env vars below in Railway to switch each card to live. `/command/setup` shows what is connected.

## Lock it to you
| Var | What |
|---|---|
| `COMMAND_OWNER_EMAIL` | Only this admin email can open `/command` |
| `COMMAND_API_TOKEN` | Long random string. Grok and Claude use it to raise decisions |

## Revenue (Stripe)
`STRIPE_SECRET_KEY_HBM`, `STRIPE_SECRET_KEY_CHECKPOINT`, `STRIPE_SECRET_KEY_WORKS`, `STRIPE_SECRET_KEY_PERSONAL`. Use restricted keys with read access to Charges and Invoices.

## Tasks (ClickUp)
- `CLICKUP_API_TOKEN`: personal token (ClickUp > Settings > Apps)
- `CLICKUP_TEAM_ID`: workspace ID (number in your ClickUp URL)
- `CLICKUP_USER_ID`: your user ID, so counts are your tasks only
- `CLICKUP_SPACES_<BUSINESS>`: comma-separated space IDs per business. HBM shows all spaces if unset.

A task counts as "needs your sign-off" when its status or a tag contains decision, approve, review, sign off or seth.

## HBM ads and socials (Meta, YouTube)
- `META_ACCESS_TOKEN` (already set), `META_HBM_AD_ACCOUNT_ID`
- `META_IG_USER_ID`, `META_FB_PAGE_ID`, optional `META_PAGE_TOKEN` if the page needs its own token
- `YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_ID`

## Calendar
`GOOGLE_CALENDAR_REFRESH_TOKEN` (calendar.readonly scope, same Google OAuth app), optional `GOOGLE_CALENDAR_ID`.

## HBM sales pipeline (GoHighLevel)
`HBM_GHL_API_KEY` (private integration token), `HBM_GHL_LOCATION_ID`, `HBM_GHL_PIPELINE_ID`.

Client leads, traffic, spend and tasks already come from BuilderPulse. Nothing to add.

## Grokbot and Claude

Slack is the shared bus. Both bots already live there.

| Var | What |
|---|---|
| `SLACK_BOT_TOKEN` | Bot with `channels:history`, `chat:write` |
| `GROK_SLACK_CHANNEL_ID` | Where Michael (Grok) posts. Feed reads it, decisions post back to it |
| `CLAUDE_SLACK_CHANNEL_ID` | Where Claude routines post (Cogsworth, status relay) |
| `GROK_BOT_USER_ID`, `CLAUDE_BOT_USER_ID` | Optional: only show that bot's messages |
| `SLACK_TEAM_DOMAIN` | Optional: makes feed items clickable |
| `GROK_WEBHOOK_URL`, `CLAUDE_WEBHOOK_URL` | Optional: also POST every decision as JSON here |
| `ANTHROPIC_API_KEY` | Already set. Claude replies to decisions with next steps |

### What happens when you click a decision
1. Saved as decided.
2. Posted to Grok's Slack thread (the one that raised it) and `GROK_WEBHOOK_URL`.
3. Claude writes next steps (shown on the card), posted to Claude's channel and `CLAUDE_WEBHOOK_URL`.

### How Grok or Claude raise a decision
```bash
curl -X POST "$APP_URL/api/command/decisions" \
  -H "Authorization: Bearer $COMMAND_API_TOKEN" \
  -H "content-type: application/json" \
  -d '{"business":"hbm","client_slug":"marnella-homes","title":"Pause the Spring Showhome ad set?","context":"CPL $48 to $63 in 7 days","options":["Pause","Give it 7 days","Refresh creative"],"raised_by":"grok","source_ref":"<slack thread ts>","urgency":"high","due_date":"2026-12-08"}'
```
Business values: `hbm`, `checkpoint`, `works`, `personal`.
