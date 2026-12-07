import { isOwner, unauthorized } from '@/lib/command/auth';
import { prisma } from '@/lib/command/db';

export const dynamic = 'force-dynamic';

/** Create: { title, business, horizon? }. Toggle: { id, done }. */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const b = await req.json().catch(() => null);
  if (!b) return Response.json({ error: 'bad body' }, { status: 400 });
  if (b.id) {
    return Response.json({
      priority: await prisma.commandPriority.update({
        where: { id: Number(b.id) },
        data: { ...(b.done != null && { done: !!b.done }), ...(b.title && { title: String(b.title) }) },
      }),
    });
  }
  if (!b.title) return Response.json({ error: 'title is required' }, { status: 400 });
  const business = b.business && b.business !== 'all' ? String(b.business) : 'hbm';
  return Response.json(
    { priority: await prisma.commandPriority.create({ data: { title: String(b.title), business, horizon: b.horizon === 'quarter' ? 'quarter' : 'week' } }) },
    { status: 201 },
  );
}

export async function DELETE(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  await prisma.commandPriority.delete({ where: { id: Number(new URL(req.url).searchParams.get('id')) } });
  return Response.json({ ok: true });
}
