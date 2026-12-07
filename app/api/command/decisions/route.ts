import { isOwner, unauthorized } from '@/lib/command/auth';
import { getDecisions, prisma, toDecision } from '@/lib/command/db';
import { getBusiness } from '@/lib/command/businesses';

export const dynamic = 'force-dynamic';

/** List decisions. ?b=hbm&status=all */
export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const url = new URL(req.url);
  const rows = await getDecisions(getBusiness(url.searchParams.get('b')).id, url.searchParams.get('status') === 'all' ? 'all' : 'open');
  return Response.json({ decisions: rows ?? [] });
}

/**
 * Raise a decision for Seth. Grok and Claude call this with
 * Authorization: Bearer COMMAND_API_TOKEN.
 * Body: { title, options: string[], business?, client_slug?, context?, raised_by?, source_ref?, source_url?, urgency?, due_date? }
 */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const b = await req.json().catch(() => null);
  if (!b?.title || !Array.isArray(b.options) || b.options.length === 0) {
    return Response.json({ error: 'title and options[] are required' }, { status: 400 });
  }
  const business = getBusiness(b.business).id;
  const row = await prisma.commandDecision.create({
    data: {
      business: business === 'all' ? 'hbm' : business,
      client_slug: b.client_slug ?? null,
      title: String(b.title).slice(0, 300),
      context: b.context ?? null,
      options: b.options.map(String).slice(0, 5),
      raised_by: ['grok', 'claude', 'clickup', 'seth'].includes(b.raised_by) ? b.raised_by : 'seth',
      source_ref: b.source_ref ?? null,
      source_url: b.source_url ?? null,
      urgency: ['low', 'normal', 'high'].includes(b.urgency) ? b.urgency : 'normal',
      due_date: b.due_date ? new Date(b.due_date) : null,
    },
  });
  return Response.json({ decision: toDecision(row) }, { status: 201 });
}
