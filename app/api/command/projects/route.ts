import { isOwner, unauthorized } from '@/lib/command/auth';
import { prisma } from '@/lib/command/db';

export const dynamic = 'force-dynamic';

/** Create: { name, business, kind?, status?, progress?, next_step?, link? }. Update: same plus id. */
export async function POST(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const b = await req.json().catch(() => null);
  if (!b) return Response.json({ error: 'bad body' }, { status: 400 });
  const data = {
    ...(b.name != null && { name: String(b.name) }),
    ...(b.business != null && { business: String(b.business) }),
    ...(b.kind != null && { kind: String(b.kind) }),
    ...(b.status != null && { status: String(b.status) }),
    ...(b.progress != null && { progress: Math.max(0, Math.min(100, Number(b.progress))) }),
    ...(b.next_step !== undefined && { next_step: b.next_step }),
    ...(b.link !== undefined && { link: b.link }),
  };
  if (b.id) return Response.json({ project: await prisma.commandProject.update({ where: { id: Number(b.id) }, data }) });
  if (!b.name) return Response.json({ error: 'name is required' }, { status: 400 });
  return Response.json({ project: await prisma.commandProject.create({ data: { name: String(b.name), ...data } }) }, { status: 201 });
}

export async function DELETE(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const id = Number(new URL(req.url).searchParams.get('id'));
  await prisma.commandProject.delete({ where: { id } });
  return Response.json({ ok: true });
}
