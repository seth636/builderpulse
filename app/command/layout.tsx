import './command.css';
import { Suspense, type ReactNode } from 'react';
import { redirect } from 'next/navigation';
import Shell from '@/components/command/Shell';
import { isOwner } from '@/lib/command/auth';
import { prisma } from '@/lib/command/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Command Center' };

export default async function CommandLayout({ children }: { children: ReactNode }) {
  if (!(await isOwner())) redirect('/login?callbackUrl=/command');
  const open = await prisma.commandDecision.count({ where: { status: 'open' } }).catch(() => 0);
  return (
    <Suspense>
      <Shell openDecisions={open}>{children}</Shell>
    </Suspense>
  );
}
