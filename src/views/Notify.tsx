// Notifications, shown the way a phone would show them. This prototype does not send real messages:
// the bell lists every message the app would send to this person (in the app, or on WhatsApp),
// and a banner drops in when a new one arrives. In production these go out through the WhatsApp Business API.
import React, { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useStore, party, route, loadName, REPLIES, senderName, senderIsUs, diffsOf, CO_ACTIONS, accountantTodo } from '../store.tsx';
import { endOfDay } from '../core.ts';
import { coTrucks } from './Receive.tsx';
import { COMPANY, ITEMS } from '../data/seed.ts';
import { clockNow } from '../lib/clock.ts';
import { when } from '../lib/format.ts';

export type Note = { key: string; at: number; icon: string; text: string; via: 'WhatsApp' | 'App' };

const DAY = 86400000;
const morning = (t: number) => { const d = new Date(t); d.setHours(9, 0, 0, 0); return d.getTime(); };
const name = (code: string) => ITEMS[code]?.name.split(',')[0] || code;
const qty = (ds: any[]) => [['short', 'missing'], ['damaged', 'damaged'], ['excess', 'extra']].map(([k, w]) => { const n = ds.filter((d: any) => d.kind === k).reduce((a: number, d: any) => a + d.qty, 0); return n ? `${n} ${w}` : ''; }).filter(Boolean).join(', ');

// A promise reminder arrives the morning before, the morning of, and when the day has passed
function reminders(key: string, dueAt: number, who: string, what: string, now: number): Note[] {
  const out: Note[] = [];
  if (now >= morning(dueAt - DAY)) out.push({ key: `${key}-tom`, at: morning(dueAt - DAY), icon: '📅', text: `Tomorrow: ${who} promised ${what}.`, via: 'WhatsApp' });
  if (now >= morning(dueAt)) out.push({ key: `${key}-today`, at: morning(dueAt), icon: '📅', text: `Today is the promised date: ${who} promised ${what}.`, via: 'WhatsApp' });
  if (now > endOfDay(dueAt)) out.push({ key: `${key}-late`, at: endOfDay(dueAt), icon: '⏰', text: `Late: ${who} promised ${what} by yesterday. Nothing has come.`, via: 'WhatsApp' });
  return out;
}

export function notesFor(state: any, role: string, partner: string): Note[] {
  const now = clockNow();
  const n: Note[] = [];
  if (!partner) {
    for (const s of state.shipments) {
      if (s.cancelledAt) continue;
      const ds = diffsOf(state, s.id);
      if (role === 'staff') {
        if (s.flow === 'transfer' && s.sentAt && !s.receipt) n.push({ key: `left-${s.id}`, at: s.sentAt, icon: '🚚', text: `${loadName(s.id)} left ${route(s).split(' → ')[0]} for ${route(s).split(' → ')[1]} (truck ${s.truckNo}).`, via: 'App' });
        if (s.byPartner && s.sentAt && !s.receipt) n.push({ key: `pin-${s.id}`, at: s.sentAt, icon: '🚚', text: `${party(s.party).name} is sending ${loadName(s.id)} to ${route(s).split(' → ')[1]}.`, via: 'App' });
        if (s.ask && !s.ask.reply && senderIsUs(s)) n.push({ key: `ask-${s.id}`, at: s.ask.at, icon: '❓', text: `The owner asks ${senderName(s)}: what happened to ${loadName(s.id)}?`, via: 'App' });
      }
      if (role === 'owner') {
        const open = ds.filter((d: any) => d.status === 'open' || d.status === 'investigating');
        if (s.receipt && ds.length && !(s.coSaved && !s.byPartner)) n.push({ key: `cnt-${s.id}`, at: s.receipt.at, icon: '⚠️', text: `${loadName(s.id)} counted by ${s.receipt.by}: ${qty(ds)}.`, via: 'App' });
        if (s.ask?.reply) n.push({ key: `rep-${s.id}`, at: s.ask.reply.at, icon: '💬', text: `${senderName(s)} answered about ${loadName(s.id)}: “${REPLIES[s.ask.reply.kind].label}”.`, via: senderIsUs(s) ? 'App' : 'WhatsApp' });
        if (s.coAsk && !s.byPartner) n.push({ key: `coask-${s.id}`, at: s.coAsk.at, icon: '❓', text: `${party(s.party).name} asks: what happened to ${loadName(s.id)}? (${qty(open.length ? open : ds)})`, via: 'App' });
        if (s.coDecision) n.push({ key: `codec-${s.id}`, at: s.coDecision.at, icon: '🧾', text: `${party(s.party).name} decided about ${loadName(s.id)}: ${CO_ACTIONS[s.coDecision.action]}.`, via: 'App' });
        for (const d of ds) {
          if (d.status !== 'waiting' || !d.decision?.dueAt) continue;
          if (d.came) { n.push({ key: `came-${d.id}`, at: d.came.at, icon: '📦', text: `${loadName(d.came.load)} brought the ${d.qty} ${name(d.item)} promised for ${loadName(s.id)}.`, via: 'App' }); continue; }
          const who = s.flow === 'outbound' ? route(s).split(' → ')[0] : senderName(s);
          n.push(...reminders(`pr-${d.id}`, d.decision.dueAt, who, `${d.qty} ${name(d.item)} (${loadName(s.id)})`, now));
        }
      }
    }
    if (role === 'owner') for (const r of state.requests || []) if (r.status === 'pending') n.push({ key: `req-${r.id || r.at}`, at: r.at, icon: '🙋', text: `${String(r.by).replace(' (staff)', '')} asks you something.`, via: 'App' });
    if (role === 'accountant') for (const r of accountantTodo(state)) n.push({ key: `acc-${r.key}`, at: r.at, icon: '🧾', text: `New from the owner: ${loadName(r.shipmentId)}${r.kind === 'follow' ? (r.type === 'match_note' ? ' · it came' : ' · transporter paid') : ''}. Enter it in Tally.`, via: 'App' });
  } else {
    for (const { s, ds, owed, came } of coTrucks(state, partner)) {
      if (role === 'staff' && !s.byPartner && s.sentAt && !s.receipt) n.push({ key: `on-${s.id}`, at: s.sentAt, icon: '🚚', text: `${loadName(s.id)} from ${COMPANY.name} is on the way (truck ${s.truckNo}).`, via: 'App' });
      if (role === 'owner') {
        if (!s.byPartner && s.receipt && ds.length) n.push({ key: `cnt-${s.id}`, at: s.receipt.at, icon: '⚠️', text: `Your store counted ${loadName(s.id)}: ${qty(ds)}.`, via: 'App' });
        if (s.coAsk?.reply) n.push({ key: `rep-${s.id}`, at: s.coAsk.reply.at, icon: '💬', text: `${COMPANY.name} answered about ${loadName(s.id)}: “${REPLIES[s.coAsk.reply.kind].label}”.`, via: 'App' });
        if (s.byPartner && s.ask) n.push({ key: `ask-${s.id}`, at: s.ask.at, icon: '❓', text: `${COMPANY.name} asks: what happened to ${loadName(s.id)}? (${qty(diffsOf(state, s.id))})`, via: 'App' });
        for (const d of came) n.push({ key: `came-${d.id}`, at: d.came.at, icon: '📦', text: `${COMPANY.name} sent the ${d.qty} ${name(d.item)} in ${loadName(d.came.load)}.`, via: 'App' });
        for (const d of owed.filter((x: any) => !x.came && x.decision?.dueAt)) n.push(...reminders(`pr-${d.id}`, d.decision.dueAt, s.byPartner ? 'you' : COMPANY.name, `${d.qty} ${name(d.item)} (${loadName(s.id)})${s.byPartner ? ` to ${COMPANY.name}` : ''}`, now));
      }
      if (role === 'accountant' && s.coDecision && !s.coDecision.doneAt) n.push({ key: `acc-${s.id}`, at: s.coDecision.at, icon: '🧾', text: `New from your owner: ${s.coDecision.action === 'pay_less' ? `debit note to ${COMPANY.name}` : s.coDecision.action === 'accept' ? 'write off' : `hold that part of ${COMPANY.name}'s bill`} (${loadName(s.id)}).`, via: 'App' });
    }
  }
  return n.filter((x) => x.at <= now).sort((a, b) => b.at - a.at).slice(0, 20);
}

const seenKey = (k: string) => `lm-seen-${k}`;

export function NotifyBell({ role, partner }: { role: string; partner: string }) {
  const { state } = useStore();
  const k = `${partner || 'us'}-${role}`;
  const notes = notesFor(state, role, partner);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => { try { return Number(localStorage.getItem(seenKey(k))) || 0; } catch { return 0; } });
  const [toast, setToast] = useState<Note | null>(null);
  const shown = useRef<{ k: string; keys: Set<string> } | null>(null);
  // a banner for each new message (not for the ones already there when this person's screen opened)
  useEffect(() => {
    if (!shown.current || shown.current.k !== k) { shown.current = { k, keys: new Set(notes.map((x) => x.key)) }; try { setSeen(Number(localStorage.getItem(seenKey(k))) || 0); } catch { /* ignore */ } return; }
    const fresh = notes.filter((x) => !shown.current!.keys.has(x.key));
    fresh.forEach((x) => shown.current!.keys.add(x.key));
    if (fresh.length) { setToast(fresh[0]); const t = setTimeout(() => setToast(null), 4500); return () => clearTimeout(t); }
  }, [k, notes.map((x) => x.key).join('|')]);
  const unread = notes.filter((x) => x.at > seen).length;
  const openIt = () => { const now = clockNow(); setOpen(!open); if (!open) { setSeen(now); try { localStorage.setItem(seenKey(k), String(now)); } catch { /* ignore */ } } };
  return (
    <div className="relative">
      <button id="btn-bell" onClick={openIt} className="relative p-1.5 rounded-md text-slate-600 hover:text-slate-950 hover:bg-slate-100 cursor-pointer" aria-label="Notifications">
        <Bell className="w-4 h-4" />
        {unread > 0 && <span id="bell-count" className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">{unread}</span>}
      </button>
      {open && (
        <div id="bell-list" className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="px-3 py-2 border-b border-slate-100 text-xs font-bold text-slate-900">Notifications<span className="block text-[10px] font-normal text-slate-500">What this person gets on their phone. Demo: nothing is really sent.</span></div>
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {!notes.length && <div className="px-3 py-3 text-xs text-slate-500">Nothing yet.</div>}
            {notes.map((x) => (
              <div key={x.key} className={`px-3 py-2 text-xs flex gap-2 ${x.at > seen ? 'bg-amber-50/50' : ''}`}>
                <span className="text-base leading-none">{x.icon}</span>
                <span className="flex-1 text-slate-800">{x.text}<span className="block text-[10px] text-slate-500">{when(x.at, clockNow())} · {x.via === 'WhatsApp' ? '💬 WhatsApp' : '📱 In the app'}</span></span>
              </div>
            ))}
          </div>
        </div>
      )}
      {toast && (
        <div id="toast" onClick={() => setToast(null)} className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] w-[22rem] max-w-[94vw] bg-white border border-slate-200 rounded-2xl shadow-xl px-3 py-2.5 flex gap-2.5 cursor-pointer">
          <span className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-white text-xs font-bold ${toast.via === 'WhatsApp' ? 'bg-emerald-600' : 'bg-slate-900'}`}>{toast.via === 'WhatsApp' ? 'WA' : 'LM'}</span>
          <span className="flex-1 text-xs text-slate-800"><b className="block text-[11px] text-slate-500">{toast.via === 'WhatsApp' ? 'WhatsApp · LoadMatch' : 'LoadMatch'} · now</b>{toast.icon} {toast.text}</span>
        </div>
      )}
    </div>
  );
}
