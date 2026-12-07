import { Gavel, History } from 'lucide-react';
import { getBusiness } from '@/lib/command/businesses';
import { getDecisions } from '@/lib/command/db';
import { sampleDecisions } from '@/lib/command/sample';
import { Card, CardHeader, Empty, SourceTag } from '@/components/command/ui';
import { DecisionCard } from '@/components/command/interactive';

export const dynamic = 'force-dynamic';

export default async function DecisionsPage({ searchParams }: { searchParams: { b?: string } }) {
  const biz = getBusiness(searchParams.b);
  const all = await getDecisions(biz.id, 'all');
  const live = !!all && all.length > 0;
  const list = live ? all! : sampleDecisions(biz.id);
  const open = list.filter(d => d.status === 'open');
  const done = list.filter(d => d.status !== 'open').slice(0, 20);
  const high = open.filter(d => d.urgency === 'high');
  const rest = open.filter(d => d.urgency !== 'high');

  return (
    <div className="space-y-[14px]">
      <div>
        <h1 className="text-[26px] font-medium tracking-[-0.01em]">{open.length} decisions waiting on you</h1>
        <p className="text-[13px] mt-1" style={{ color: 'var(--cc-text-2)' }}>
          Pick an option. It is logged, sent to Grok in Slack, and Claude replies with next steps.
        </p>
      </div>
      <div className="grid grid-cols-12 gap-[14px]">
        <Card className="col-span-12 xl:col-span-8">
          <CardHeader icon={Gavel} title="Open" right={<SourceTag source="builderpulse" live={live} setup="Grok and Claude raise decisions via POST /api/command/decisions" />} />
          {high.length > 0 && <div className="text-[11px] uppercase tracking-[0.1em] mb-2" style={{ color: 'var(--cc-warn)' }}>Urgent</div>}
          <div className="grid md:grid-cols-2 gap-2.5">{high.map(d => <DecisionCard key={d.id} d={d} />)}</div>
          {rest.length > 0 && <div className="text-[11px] uppercase tracking-[0.1em] mt-5 mb-2" style={{ color: 'var(--cc-text-3)' }}>Everything else</div>}
          <div className="grid md:grid-cols-2 gap-2.5">{rest.map(d => <DecisionCard key={d.id} d={d} />)}</div>
          {open.length === 0 && <Empty>Inbox zero on decisions.</Empty>}
        </Card>
        <Card className="col-span-12 xl:col-span-4">
          <CardHeader icon={History} title="Decided" sub="Last 20" />
          <div className="space-y-2">
            {done.length === 0 && <Empty>Your decisions show up here with Claude&apos;s next steps.</Empty>}
            {done.map(d => <DecisionCard key={d.id} d={d} />)}
          </div>
        </Card>
      </div>
    </div>
  );
}
