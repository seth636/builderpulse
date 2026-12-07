import { Bot, MessagesSquare } from 'lucide-react';
import { getBusiness } from '@/lib/command/businesses';
import { prisma } from '@/lib/command/db';
import { fetchFeed } from '@/lib/command/sources';
import { sampleFeed } from '@/lib/command/sample';
import { Card, CardHeader, Empty, FromBadge, SourceTag } from '@/components/command/ui';
import { TalkBox } from '@/components/command/interactive';

export const dynamic = 'force-dynamic';

export default async function TalkPage({ searchParams }: { searchParams: { b?: string } }) {
  const biz = getBusiness(searchParams.b);
  const [messages, feed] = await Promise.all([
    prisma.commandMessage.findMany({ where: biz.id === 'all' ? {} : { business: biz.id }, orderBy: { created_at: 'desc' }, take: 40 }).catch(() => []),
    fetchFeed(),
  ]);
  const f = feed ?? sampleFeed();
  return (
    <div className="space-y-[14px]">
      <div>
        <h1 className="text-[26px] font-medium tracking-[-0.01em]">Talk to Claude and Grok</h1>
        <p className="text-[13px] mt-1" style={{ color: 'var(--cc-text-2)' }}>One box, both operators. Claude replies here. Grok picks it up in Slack.</p>
      </div>
      <div className="grid grid-cols-12 gap-[14px]">
        <Card className="col-span-12 xl:col-span-7">
          <CardHeader icon={Bot} title={`Send to ${biz.id === 'all' ? 'all businesses' : biz.name}`} />
          <TalkBox business={biz.id} />
          <div className="mt-6 space-y-2">
            {messages.length === 0 && <Empty>Your conversation log shows up here.</Empty>}
            {messages.map(m => (
              <div key={m.id} className="cc-panel p-3" style={{ marginLeft: m.author === 'seth' ? 40 : 0, marginRight: m.author === 'seth' ? 0 : 40 }}>
                <div className="flex items-center gap-2 text-[11px] mb-1" style={{ color: 'var(--cc-text-3)' }}>
                  <FromBadge from={m.author} />
                  <span>{m.author === 'seth' ? `to ${m.target}` : ''}</span>
                  <span className="ml-auto">{m.created_at.toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Vancouver' })}</span>
                </div>
                <p className="text-[13px] leading-relaxed whitespace-pre-line" style={{ color: 'var(--cc-text-2)' }}>{m.body}</p>
              </div>
            ))}
          </div>
        </Card>
        <Card className="col-span-12 xl:col-span-5">
          <CardHeader icon={MessagesSquare} title="Side by side" sub="Grok on the left, Claude on the right" right={<SourceTag source="grok" live={!!feed} setup="Add SLACK_BOT_TOKEN + channel IDs" />} />
          <div className="grid grid-cols-2 gap-2">
            {(['grok', 'claude'] as const).map(who => (
              <div key={who} className="space-y-2">
                <FromBadge from={who} />
                {f.filter(x => x.from === who).slice(0, 10).map(x => (
                  <a key={x.id} href={x.url} target="_blank" rel="noreferrer" className="block cc-panel p-2.5 text-[12px] leading-relaxed" style={{ color: 'var(--cc-text-2)' }}>
                    {x.text}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
