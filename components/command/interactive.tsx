'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, Plus, Send, X } from 'lucide-react';
import type { Decision, Priority, TaskStats } from '@/lib/command/types';
import { GlowBars } from './charts';
import { FromBadge } from './ui';

const BIZ_SHORT: Record<string, string> = { hbm: 'HBM', checkpoint: 'CheckPoint', works: 'The Works', personal: 'Personal' };

function dueLabel(iso?: string | null) {
  if (!iso) return null;
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86400000);
  if (days < 0) return { text: `${-days}d late`, color: 'var(--cc-down)' };
  if (days === 0) return { text: 'Today', color: 'var(--cc-warn)' };
  return { text: `${days}d`, color: 'var(--cc-text-3)' };
}

export function DecisionCard({ d, compact = false }: { d: Decision; compact?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>(d.status === 'decided' ? 'sent' : 'idle');
  const [picked, setPicked] = useState<string | null>(d.decision ?? null);
  const [reply, setReply] = useState<string | null>(d.claudeReply ?? null);
  const [msg, setMsg] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [, start] = useTransition();
  const due = dueLabel(d.due);

  async function choose(choice: string) {
    if (d.sample) {
      setPicked(choice);
      setState('sent');
      setMsg('Sample card. Real cards send to Claude and Grok.');
      return;
    }
    setPicked(choice);
    setState('sending');
    const res = await fetch(`/api/command/decisions/${d.id}/decide`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ choice, note: note || undefined }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setState('error');
      setMsg(j.error || 'Could not send');
      return;
    }
    setState('sent');
    setReply(j.decision?.claudeReply ?? null);
    setMsg(`Sent to ${[j.sentToClaude && 'Claude', j.sentToGrok && 'Grok'].filter(Boolean).join(' + ') || 'log (connect Slack to relay)'}`);
    start(() => router.refresh());
  }

  return (
    <div className="cc-panel p-3.5" style={{ borderColor: d.urgency === 'high' && state !== 'sent' ? 'rgba(255,181,71,0.35)' : undefined }}>
      <div className="flex items-center gap-2 text-[11px] mb-1.5" style={{ color: 'var(--cc-text-3)' }}>
        <FromBadge from={d.raisedBy} />
        <span>·</span>
        <span>{BIZ_SHORT[d.business]}{d.clientSlug ? ` / ${d.clientSlug.replace(/-/g, ' ')}` : ''}</span>
        {due && <span className="ml-auto font-medium" style={{ color: due.color }}>{due.text}</span>}
      </div>
      <div className="text-[13px] font-medium leading-snug">{d.title}</div>
      {!compact && d.context && <p className="text-[12px] mt-1 leading-relaxed" style={{ color: 'var(--cc-text-2)' }}>{d.context}</p>}
      {state === 'sent' ? (
        <div className="mt-2.5 text-[12px]">
          <div className="flex items-center gap-1.5" style={{ color: 'var(--cc-up)' }}>
            <Check size={13} strokeWidth={2} /> {picked}
          </div>
          {msg && <div className="mt-1" style={{ color: 'var(--cc-text-3)' }}>{msg}</div>}
          {reply && !compact && (
            <p className="mt-2 leading-relaxed whitespace-pre-line" style={{ color: 'var(--cc-text-2)' }}>
              <b style={{ color: 'var(--cc-claude)' }}>Claude:</b> {reply}
            </p>
          )}
        </div>
      ) : (
        <>
          {!compact && (
            <input value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note (optional)"
              className="mt-2.5 w-full rounded-lg px-3 py-1.5 text-[12px] outline-none"
              style={{ background: 'var(--cc-card)', border: '1px solid var(--cc-line)', color: 'var(--cc-text)' }} />
          )}
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {d.options.map(o => (
              <button key={o} className="cc-btn" disabled={state === 'sending'} onClick={() => choose(o)}>
                {state === 'sending' && picked === o && <Loader2 size={12} className="animate-spin" />}
                {o}
              </button>
            ))}
          </div>
          {state === 'error' && <div className="text-[11px] mt-1.5" style={{ color: 'var(--cc-down)' }}>{msg}</div>}
        </>
      )}
    </div>
  );
}

export function TasksChart({ tasks }: { tasks: TaskStats }) {
  const [mode, setMode] = useState<'daily' | 'weekly'>('daily');
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-4 text-[11px]" style={{ color: 'var(--cc-text-2)' }}>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: 'var(--cc-glow)' }} />Completed</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: 'var(--cc-down)' }} />Overdue</span>
        </div>
        <div className="cc-pill-group" style={{ padding: 3 }}>
          {(['daily', 'weekly'] as const).map(m => (
            <button key={m} className="cc-pill" style={{ padding: '4px 12px', fontSize: 11 }} data-active={mode === m} onClick={() => setMode(m)}>
              {m === 'daily' ? 'Daily' : 'Weekly'}
            </button>
          ))}
        </div>
      </div>
      <GlowBars data={mode === 'daily' ? tasks.daily : tasks.weekly} keys={['completed', 'overdue']} names={['Completed', 'Overdue']} height={190} />
    </div>
  );
}

export function Priorities({ items, business, sample }: { items: Priority[]; business: string; sample: boolean }) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!text.trim()) return;
    setBusy(true);
    const res = await fetch('/api/command/priorities', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: text.trim(), business }),
    });
    setBusy(false);
    if (res.ok) {
      setText('');
      router.refresh();
      const j = await res.json();
      setList(l => [...l.filter(p => p.id > 0), { ...j.priority }]);
    }
  }
  async function toggle(p: Priority) {
    setList(l => l.map(x => (x.id === p.id ? { ...x, done: !x.done } : x)));
    if (p.id > 0) await fetch('/api/command/priorities', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: p.id, done: !p.done }) });
  }

  return (
    <div className="space-y-2">
      {list.map(p => (
        <button key={p.id} onClick={() => toggle(p)} className="w-full flex items-start gap-2.5 text-left group">
          <span className="mt-[1px] w-[18px] h-[18px] rounded-md flex items-center justify-center shrink-0 transition-colors"
            style={{ border: `1px solid ${p.done ? 'var(--cc-glow)' : 'var(--cc-line-hover)'}`, background: p.done ? 'var(--cc-glow)' : 'transparent' }}>
            {p.done && <Check size={12} strokeWidth={3} color="#031c1d" />}
          </span>
          <span className="text-[13px] leading-snug" style={{ color: p.done ? 'var(--cc-text-3)' : 'var(--cc-text)', textDecoration: p.done ? 'line-through' : 'none' }}>
            {p.title}
            {p.horizon === 'quarter' && <span className="ml-2 text-[10px] uppercase tracking-wider" style={{ color: 'var(--cc-text-3)' }}>Quarter</span>}
          </span>
        </button>
      ))}
      <div className="flex gap-2 pt-1">
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()}
          placeholder={sample ? 'Add your first real priority' : 'Add a priority'}
          className="flex-1 rounded-lg px-3 py-1.5 text-[12px] outline-none"
          style={{ background: 'var(--cc-card-2)', border: '1px solid var(--cc-line)', color: 'var(--cc-text)' }} />
        <button className="cc-icon-btn" style={{ width: 32, height: 32 }} onClick={add} disabled={busy} aria-label="Add priority">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
        </button>
      </div>
    </div>
  );
}

export function TalkBox({ business, compact = false }: { business: string; compact?: boolean }) {
  const [target, setTarget] = useState<'both' | 'claude' | 'grok'>('both');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    setResult(null);
    const res = await fetch('/api/command/message', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ business, target, text }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setResult({ ok: false, text: j.error || 'Could not send' });
    setText('');
    setResult({ ok: true, text: j.claudeReply ? `Claude: ${j.claudeReply}` : j.grok ? 'Sent to Grok.' : 'Logged. Connect Slack or webhooks to relay.' });
    router.refresh();
  }

  return (
    <div>
      <div className="flex gap-2 mb-2">
        {(['both', 'claude', 'grok'] as const).map(t => (
          <button key={t} onClick={() => setTarget(t)} className="cc-pill" data-active={target === t} style={{ padding: '4px 12px', fontSize: 11 }}>
            {t === 'both' ? 'Both' : t === 'claude' ? 'Claude' : 'Grok'}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <textarea value={text} onChange={e => setText(e.target.value)} rows={compact ? 2 : 4}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); }}
          placeholder="Tell Claude or Grok what to do next. Cmd+Enter to send."
          className="flex-1 rounded-xl px-3 py-2 text-[13px] outline-none resize-none"
          style={{ background: 'var(--cc-card-2)', border: '1px solid var(--cc-line)', color: 'var(--cc-text)' }} />
        <button className="cc-btn-glow self-end" onClick={send} disabled={busy}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Send
        </button>
      </div>
      {result && (
        <div className="mt-2 text-[12px] flex gap-2 leading-relaxed whitespace-pre-line" style={{ color: result.ok ? 'var(--cc-text-2)' : 'var(--cc-down)' }}>
          {!result.ok && <X size={13} className="mt-[2px]" />}
          {result.text}
        </div>
      )}
    </div>
  );
}
