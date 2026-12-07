/**
 * The decision loop. When Seth decides something in the dashboard:
 *  1. It is saved (CommandDecision.status = decided).
 *  2. Grokbot gets it: posted to the Slack thread the card came from
 *     (or GROK_SLACK_CHANNEL_ID), and to GROK_WEBHOOK_URL if set.
 *  3. Claude gets it: Anthropic API turns it into next steps (saved as
 *     claude_reply), posted to CLAUDE_SLACK_CHANNEL_ID, and to
 *     CLAUDE_WEBHOOK_URL if set (e.g. a Claude Code routine trigger).
 * Free-form messages from the dashboard's "Talk to Claude / Grok" box use the same path.
 */
import { prisma, toDecision } from './db';
import type { Decision } from './types';

const BUSINESS_NAME: Record<string, string> = {
  hbm: 'Home Builder Marketers', checkpoint: 'CheckPoint', works: 'The Works Okanagan', personal: 'Personal',
};

async function slackPost(channel: string, text: string, thread_ts?: string) {
  const token = process.env.SLACK_BOT_TOKEN;
  if (!token || !channel) return false;
  const res = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ channel, text, ...(thread_ts ? { thread_ts } : {}) }),
  }).then(r => r.json()).catch(() => ({ ok: false }));
  return !!res.ok;
}

async function webhook(url: string | undefined, payload: unknown) {
  if (!url) return false;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(process.env.COMMAND_WEBHOOK_SECRET ? { 'x-command-secret': process.env.COMMAND_WEBHOOK_SECRET } : {}),
    },
    body: JSON.stringify(payload),
  }).catch(() => null);
  return !!res?.ok;
}

async function askClaude(prompt: string): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.COMMAND_CLAUDE_MODEL || 'claude-sonnet-5-5',
        max_tokens: 600,
        system:
          "You are Claude, Seth Van Daele's operator. Seth runs Home Builder Marketers (HBM), CheckPoint and The Works Okanagan. " +
          'When Seth makes a decision or sends a note, reply in under 90 words: confirm it in one line, then list the 1 to 3 next actions and who owns each (Seth, Claude, Grok, or the HBM team). Plain text, no emoji, no preamble.',
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`anthropic ${res.status}`);
    const j = await res.json();
    return (j.content || []).map((c: any) => c.text || '').join('').trim() || null;
  } catch (e) {
    console.error('[command] claude', e);
    return null;
  }
}

export interface RelayResult {
  decision: Decision;
  sentToGrok: boolean;
  sentToClaude: boolean;
}

export async function decide(id: number, choice: string, note?: string): Promise<RelayResult> {
  const row = await prisma.commandDecision.update({
    where: { id },
    data: { status: 'decided', decision: choice, note: note || null, decided_at: new Date() },
  });

  const header = `Decision from Seth (${BUSINESS_NAME[row.business] ?? row.business}${row.client_slug ? ' / ' + row.client_slug : ''})`;
  const body = `${header}\nQ: ${row.title}\nDecision: ${choice}${note ? `\nNote: ${note}` : ''}`;
  const payload = {
    type: 'decision', id: row.id, business: row.business, client: row.client_slug, title: row.title,
    context: row.context, decision: choice, note, raised_by: row.raised_by, source_ref: row.source_ref,
  };

  const grokChannel = process.env.GROK_SLACK_CHANNEL_ID || '';
  const [grokSlack, grokHook, claudeReply, claudeHook] = await Promise.all([
    slackPost(grokChannel, body, row.raised_by === 'grok' ? row.source_ref ?? undefined : undefined),
    webhook(process.env.GROK_WEBHOOK_URL, payload),
    askClaude(`${body}${row.context ? `\nContext: ${row.context}` : ''}\nRaised by: ${row.raised_by}`),
    webhook(process.env.CLAUDE_WEBHOOK_URL, payload),
  ]);

  let claudeSlack = false;
  if (process.env.CLAUDE_SLACK_CHANNEL_ID) {
    claudeSlack = await slackPost(
      process.env.CLAUDE_SLACK_CHANNEL_ID,
      claudeReply ? `${body}\n\nClaude: ${claudeReply}` : body,
      row.raised_by === 'claude' ? row.source_ref ?? undefined : undefined,
    );
  }

  const sentToGrok = grokSlack || grokHook;
  const updated = await prisma.commandDecision.update({
    where: { id },
    data: { claude_reply: claudeReply, grok_sent_at: sentToGrok ? new Date() : null },
  });

  await prisma.commandMessage.createMany({
    data: [
      { business: row.business, target: 'both', author: 'seth', body, ref_type: 'decision', ref_id: String(id) },
      ...(claudeReply ? [{ business: row.business, target: 'claude', direction: 'in', author: 'claude', body: claudeReply, ref_type: 'decision', ref_id: String(id) }] : []),
    ],
  });

  return { decision: toDecision(updated), sentToGrok, sentToClaude: !!claudeReply || claudeHook || claudeSlack };
}

export async function sendMessage(business: string, target: 'claude' | 'grok' | 'both', text: string) {
  const body = `Note from Seth (${BUSINESS_NAME[business] ?? 'All businesses'}): ${text}`;
  await prisma.commandMessage.create({ data: { business, target, author: 'seth', body } });

  let grok = false;
  let claudeReply: string | null = null;
  if (target !== 'claude') {
    const [a, b] = await Promise.all([
      slackPost(process.env.GROK_SLACK_CHANNEL_ID || '', body),
      webhook(process.env.GROK_WEBHOOK_URL, { type: 'message', business, text }),
    ]);
    grok = a || b;
  }
  if (target !== 'grok') {
    claudeReply = await askClaude(body);
    await Promise.all([
      webhook(process.env.CLAUDE_WEBHOOK_URL, { type: 'message', business, text }),
      process.env.CLAUDE_SLACK_CHANNEL_ID
        ? slackPost(process.env.CLAUDE_SLACK_CHANNEL_ID, claudeReply ? `${body}\n\nClaude: ${claudeReply}` : body)
        : Promise.resolve(false),
    ]);
    if (claudeReply) {
      await prisma.commandMessage.create({ data: { business, target: 'claude', direction: 'in', author: 'claude', body: claudeReply } });
    }
  }
  return { grok, claudeReply };
}
