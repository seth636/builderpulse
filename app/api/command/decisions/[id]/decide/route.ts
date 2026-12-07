import { isOwner, unauthorized } from '@/lib/command/auth';
import { decide } from '@/lib/command/relay';
import { prisma } from '@/lib/command/db';

export const dynamic = 'force-dynamic';

/** Body: { choice: string, note?: string } or { dismiss: true } */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  if (!(await isOwner(req))) return unauthorized();
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Sample decisions cannot be sent. Raise a real one first.' }, { status: 400 });
  }
  const body = await req.json().catch(() => ({}));
  if (body.dismiss) {
    await prisma.commandDecision.update({ where: { id }, data: { status: 'dismissed', decided_at: new Date() } });
    return Response.json({ ok: true });
  }
  if (!body.choice) return Response.json({ error: 'choice is required' }, { status: 400 });
  try {
    return Response.json(await decide(id, String(body.choice), body.note ? String(body.note) : undefined));
  } catch (e) {
    console.error('[command] decide', e);
    return Response.json({ error: 'Could not save decision' }, { status: 500 });
  }
}
