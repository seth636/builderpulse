import { Check, Plug, X } from 'lucide-react';
import { CONNECTIONS } from '@/lib/command/connections';
import { Card, CardHeader } from '@/components/command/ui';

export const dynamic = 'force-dynamic';

export default function SetupPage() {
  const rows = CONNECTIONS.map(c => ({ ...c, ok: c.vars.every(v => !!process.env[v]), missing: c.vars.filter(v => !process.env[v]) }));
  const done = rows.filter(r => r.ok).length;
  return (
    <div className="space-y-[14px]">
      <div>
        <h1 className="text-[26px] font-medium tracking-[-0.01em]">{done} of {rows.length} sources connected</h1>
        <p className="text-[13px] mt-1" style={{ color: 'var(--cc-text-2)' }}>
          Anything not connected shows sample data marked in amber. Add the env vars in Railway, redeploy, done. Full guide: docs/command-center/SETUP.md
        </p>
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-[14px]">
        {rows.map(r => (
          <Card key={r.name}>
            <CardHeader icon={Plug} title={r.name} sub={r.what}
              right={r.ok
                ? <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--cc-up)' }}><Check size={13} /> Live</span>
                : <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--cc-warn)' }}><X size={13} /> Not set</span>} />
            <div className="flex flex-wrap gap-1.5">
              {r.vars.map(v => (
                <code key={v} className="text-[11px] rounded-md px-2 py-0.5" style={{ background: 'var(--cc-card-2)', color: process.env[v] ? 'var(--cc-text-2)' : 'var(--cc-warn)' }}>{v}</code>
              ))}
              {(r.optional || []).map(v => (
                <code key={v} className="text-[11px] rounded-md px-2 py-0.5" style={{ background: 'var(--cc-card-2)', color: 'var(--cc-text-3)' }}>{v}{process.env[v] ? ' ✓' : ''}</code>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
