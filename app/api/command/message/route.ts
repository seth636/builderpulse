import { isOwner, unauthorized } from '@/lib/command/auth';
import { sendMessage } from '@/lib/command/relay';
import { prisma } from '@/lib/command/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const b = new URL(req.url).searchParams.get('b');
  const rows = await prisma.commandMessage
    .findMany({ where: b && b !== 'all' ? { business: b } : {}, orderBy: { created_at: 'desc' }, take: 30 })
    .catch(() => []);
  return Response.json({ messages: rows });
}

/** Body: { business, target: 'claude' | 'grok' | 'both', text } */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const b = await req.json().catch(() => null);
  if (!b?.text) return Response.json({ error: 'text is required' }, { status: 400 });
  const target = ['claude', 'grok', 'both'].includes(b.target) ? b.target : 'both';
  try {
    return Response.json(await sendMessage(String(b.business || 'all'), target, String(b.text).slice(0, 4000)));
  } catch (e) {
    console.error('[command] message', e);
    return Response.json({ error: 'Could not send' }, { status: 500 });
  }
}
