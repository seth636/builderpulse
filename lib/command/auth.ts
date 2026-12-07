import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

/**
 * Command Center is for Seth only.
 * Browser: a BuilderPulse admin session (and COMMAND_OWNER_EMAIL if set).
 * Bots (Grok, Claude routines): Authorization: Bearer COMMAND_API_TOKEN.
 */
export async function isOwner(req?: Request): Promise<boolean> {
  // Local preview only. Never active in production builds.
  if (process.env.NODE_ENV !== 'production' && process.env.COMMAND_DEV_PREVIEW === '1') return true;
  const token = process.env.COMMAND_API_TOKEN;
  const header = req?.headers.get('authorization');
  if (token && header === `Bearer ${token}`) return true;
  const session = await getServerSession(authOptions);
  const user = session?.user as { email?: string; role?: string } | undefined;
  if (!user || user.role !== 'admin') return false;
  const owner = process.env.COMMAND_OWNER_EMAIL;
  return !owner || user.email?.toLowerCase() === owner.toLowerCase();
}

export const unauthorized = () => Response.json({ error: 'Unauthorized' }, { status: 401 });
