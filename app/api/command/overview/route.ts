import { isOwner, unauthorized } from '@/lib/command/auth';
import { getOverview } from '@/lib/command/overview';
import { getBusiness } from '@/lib/command/businesses';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!(await isOwner(req))) return unauthorized();
  const b = getBusiness(new URL(req.url).searchParams.get('b')).id;
  return Response.json(await getOverview(b));
}
