'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus } from 'lucide-react';
import type { Project } from '@/lib/command/types';

const COLS: { id: Project['status']; label: string; color: string }[] = [
  { id: 'active', label: 'Active', color: 'var(--cc-glow)' },
  { id: 'paused', label: 'Paused', color: 'var(--cc-warn)' },
  { id: 'idea', label: 'Ideas', color: 'var(--cc-text-3)' },
  { id: 'shipped', label: 'Shipped', color: 'var(--cc-up)' },
];
const BIZ: Record<string, string> = { hbm: 'HBM', checkpoint: 'CheckPoint', works: 'The Works', personal: 'Personal' };

export default function ProjectBoard({ projects, business, sample }: { projects: Project[]; business: string; sample: boolean }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [biz, setBiz] = useState(business === 'all' ? 'personal' : business);
  const [kind, setKind] = useState<Project['kind']>('side');
  const [busy, setBusy] = useState(false);

  async function save(body: Record<string, unknown>) {
    setBusy(true);
    await fetch('/api/command/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    setBusy(false);
    router.refresh();
  }

  const input = { background: 'var(--cc-card-2)', border: '1px solid var(--cc-line)', color: 'var(--cc-text)' };

  return (
    <div className="space-y-[14px]">
      <div className="cc-card flex flex-wrap gap-2 items-center">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="New project, e.g. Crap Chat"
          className="flex-1 min-w-[220px] rounded-lg px-3 py-2 text-[13px] outline-none" style={input} />
        <select value={biz} onChange={e => setBiz(e.target.value)} className="rounded-lg px-3 py-2 text-[13px]" style={input}>
          {Object.entries(BIZ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={kind} onChange={e => setKind(e.target.value as Project['kind'])} className="rounded-lg px-3 py-2 text-[13px]" style={input}>
          <option value="side">Side project</option><option value="internal">Internal</option><option value="client">Client</option>
        </select>
        <button className="cc-btn-glow" disabled={busy || !name.trim()} onClick={() => { save({ name: name.trim(), business: biz, kind }); setName(''); }}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add project
        </button>
        {sample && <span className="text-[11px] w-full" style={{ color: 'var(--cc-warn)' }}>Showing sample projects. Add your first real one above.</span>}
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-[14px]">
        {COLS.map(col => {
          const items = projects.filter(p => p.status === col.id);
          return (
            <div key={col.id} className="cc-card">
              <div className="flex items-center gap-2 mb-3 text-[13px] font-medium">
                <span className="w-2 h-2 rounded-full" style={{ background: col.color }} />{col.label}
                <span className="ml-auto text-[12px]" style={{ color: 'var(--cc-text-3)' }}>{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map(p => (
                  <div key={p.id} className="cc-panel p-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-medium truncate">{p.name}</span>
                      <span className="ml-auto text-[10px] uppercase tracking-wider" style={{ color: 'var(--cc-text-3)' }}>{BIZ[p.business]}</span>
                    </div>
                    <input type="range" min={0} max={100} step={5} defaultValue={p.progress} disabled={p.id < 0}
                      onMouseUp={e => save({ id: p.id, progress: Number((e.target as HTMLInputElement).value) })}
                      className="w-full mt-2 accent-[#01dcd8]" aria-label="Progress" />
                    <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--cc-text-3)' }}>
                      <span className="truncate">{p.nextStep ? `Next: ${p.nextStep}` : 'No next step'}</span>
                      <span>{p.progress}%</span>
                    </div>
                    {p.id > 0 && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        <button className="cc-btn" style={{ padding: '3px 8px', fontSize: 11 }}
                          onClick={() => { const n = prompt('Next step?', p.nextStep ?? ''); if (n !== null) save({ id: p.id, next_step: n }); }}>Next step</button>
                        {COLS.filter(c => c.id !== p.status).map(c => (
                          <button key={c.id} className="cc-btn" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => save({ id: p.id, status: c.id })}>{c.label}</button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
