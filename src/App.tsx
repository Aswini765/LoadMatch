import { clockNow, clockOffset } from './lib/clock.ts';
import { NotifyBell } from './views/Notify.tsx';
import { dueWhen } from './core.ts';
import React, { useEffect, useState } from 'react';
import { Menu, MapPin, Settings2, BookOpen, X } from 'lucide-react';
import { COMPANY } from './data/seed.ts';
import { WHO, getWho, setWhoSaved } from './lib/who.ts';
import Home from './views/Home.tsx';
import Staff from './views/Staff.tsx';
import Masters from './views/Masters.tsx';
import Accountant from './views/Accountant.tsx';
import Dispatch from './views/Dispatch.tsx';
import Receive, { ReceiveTab, CountBack, SenderReply, PartnerApp, coCounts } from './views/Receive.tsx';
import Owner, { EvidenceView } from './views/Owner.tsx';
import { useStore, receiptOverdue, countedByUs, atGate, shipmentOf, unpackLoad } from './store.tsx';
import { PARTIES } from './data/seed.ts';
import Reports from './views/Reports.tsx';
import SopModal from './views/SopModal.tsx';
import SettingsModal from './views/SettingsModal.tsx';
import type { Go } from './views/ui.tsx';

const ROLES = [
  ['home', 'Home'],
  ['staff', 'Staff'],
  ['owner', 'Owner'],
  ['accountant', 'Accountant'],
  ['setup', 'Setup'],
  ['reports', 'Reports'],
];

function SyncChip() {
  const { sync } = useStore();
  const label = !sync.shared ? 'This device only' : !sync.online ? `Offline • ${sync.pending} waiting` : sync.pending ? `Syncing ${sync.pending}` : 'Shared • live';
  const dot = !sync.shared ? 'bg-slate-400' : !sync.online ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <span id="sync-chip" title={sync.shared ? 'Dispatch, receivers and the owner see the same data' : 'Data is saved in this browser only. Connect Supabase to share across phones.'}
      className="hidden md:inline-flex items-center space-x-1.5 text-slate-600 bg-slate-50 border border-slate-200/80 px-2 py-1 rounded-md">
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`}></span><span>{label}</span>
    </span>
  );
}

// What is waiting for each role, shown on the nav so nobody has to go looking
function useBadges() {
  const { state } = useStore();
  const now = clockNow();
  const owner = state.diffs.filter((d: any) => d.status === 'open' || d.status === 'investigating').length + (state.requests || []).filter((r: any) => r.status === 'pending').length
    + state.diffs.filter((d: any) => d.status === 'waiting' && !d.came && dueWhen(d.decision?.dueAt, now)).length;
  const todo = state.drafts.filter((d: any) => d.status === 'pending' && d.diffId).length;
  const late = state.shipments.filter((s: any) => receiptOverdue(state, s, now)).length;
  const loading = state.shipments.filter((s: any) => !s.sentAt && !s.cancelledAt && !atGate(s.flow)).length;
  const toCount = state.shipments.filter((s: any) => !s.receipt && !s.cancelledAt && countedByUs(s) && (s.flow !== 'transfer' || s.sentAt)).length;
  return {
    staff: late ? { n: late, cls: 'bg-rose-600' } : toCount + loading ? { n: toCount + loading, cls: 'bg-sky-600' } : null,
    owner: owner ? { n: owner, cls: 'bg-amber-500' } : null,
    accountant: todo ? { n: todo, cls: 'bg-emerald-600' } : null,
  } as Record<string, { n: number; cls: string } | null>;
}

// the page scrolls inside the main column, so reset that (and the window) when the screen changes
const toTop = () => { window.scrollTo(0, 0); document.getElementById('main-topbar')?.parentElement?.scrollTo(0, 0); };

// Links shared on WhatsApp open one screen directly: #/r/<truck>/<token>/<load> (receiver), #/c/<truck>/<token>/<count> (count back to sender), #/e/<diff>/<token> (evidence)
function useHashRoute() {
  const read = () => {
    const co = window.location.hash.match(/^#\/co\/([^/?#]+)(?:\/(home|staff|owner|accountant))?/);
    if (co) return { kind: 'co', id: co[1], token: co[2] || 'home', payload: '' };
    const m = window.location.hash.match(/^#\/(r|e|c|a)\/([^/]+)\/([^/?#]+)(?:\/([^/?#]+))?/);
    // "counting as the customer's store" lasts only while moving between their store screen and a count
    if (!m || m[1] !== 'r') { try { sessionStorage.removeItem('lm-as-store'); } catch { /* ignore */ } }
    return m ? { kind: m[1], id: decodeURIComponent(m[2]), token: m[3], payload: m[4] || '' } : null;
  };
  const [r, setR] = useState(read);
  // every new screen starts at the top
  useEffect(() => { const on = () => { setR(read()); toTop(); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return r;
}

// Shown only after the owner jumped the demo clock ahead (Settings), so it is clear the date is pretend
function ClockChip() {
  if (!clockOffset()) return null;
  return <span id="clock-chip" className="px-2 py-1 rounded-md bg-violet-50 border border-violet-200 text-violet-900 font-semibold">🕒 Demo date: {new Date(clockNow()).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>;
}

export default function App() {
  const [who, setWho] = useState(getWho);
  const [view, setView] = useState(() => (getWho() ? WHO[getWho()].main : 'home'));
  // Top bar: Home · Dispatch · Store · Owner always (the order a truck moves). Tapping a person's tab becomes that person
  // (demo); Reports shows next to Owner for the owner.
  const roles = ROLES.filter(([id]) => !['reports', 'setup'].includes(id) || who === 'owner');
  const TAB_WHO: Record<string, string> = { staff: 'staff', owner: 'owner', accountant: 'accountant' };
  const openTab = (id: string) => (TAB_WHO[id] && TAB_WHO[id] !== who ? pickWho(TAB_WHO[id]) : go(id));
  const pickWho = (w: string) => { setWhoSaved(w); setWho(w); go(WHO[w].main); };
  const switchWho = () => { setWhoSaved(''); setWho(''); go('home'); };
  const [openId, setOpenId] = useState<string | null>(null);
  const link = useHashRoute();
  // the menu is hidden only for outsiders who opened a WhatsApp link; own staff (a role is picked) keep it
  // A customer who opens our link gets the same LoadMatch, as their own company: Home, Staff, Owner
  const { state: appState } = useStore();
  const asStore = (() => { try { return sessionStorage.getItem('lm-as-store') || ''; } catch { return ''; } })();
  const linkShip = link?.kind === 'r' ? (shipmentOf(appState, link.id) || (link.payload ? unpackLoad(link.id, link.token, link.payload)?.shipment : null)) : null;
  const partner = link?.kind === 'co' ? link.id : linkShip?.flow === 'outbound' ? linkShip.party : '';
  const ptab = link?.kind === 'co' ? link.token : asStore ? 'staff' : 'owner';
  const pTabs: [string, string][] = [['home', 'Home'], ['staff', 'Staff'], ['owner', 'Owner'], ['accountant', 'Accountant']];
  const pc = partner ? coCounts(appState, partner) : null;
  const pBadge = (id: string) => { const n = pc ? (pc as any)[id] : 0; return n ? <span className={`ml-1.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold text-white ${id === 'owner' ? 'bg-amber-500' : id === 'staff' ? 'bg-rose-500' : 'bg-violet-500'}`}>{n}</span> : null; };
  const pGo = (t: string) => { window.location.hash = `#/co/${partner}/${t}`; setMobileOpen(false); toTop(); };
  const bare = Boolean(link) && !who && !partner;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sopOpen, setSopOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nav, setNav] = useState(0); // a nav click always reopens the role's main screen
  const badges = useBadges();

  const go: Go = (v, opts = {}) => {
    setView(v);
    setOpenId(opts.id ?? null);
    if (window.location.hash) history.replaceState(null, '', window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    setNav((n) => n + 1);
    setMobileOpen(false);
    toTop();
  };

  return (
    <div className="flex h-screen w-full max-w-full overflow-hidden bg-slate-50 text-slate-900 font-sans antialiased">
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto overflow-x-hidden">
        <header id="main-topbar" className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0 z-30 shadow-2xs sticky top-0">
          <div className="flex items-center space-x-3 shrink-0">
            {(!bare || partner) && <button id="btn-toggle-mobile-menu" onClick={() => setMobileOpen((o) => !o)} className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 sm:hidden cursor-pointer" aria-label="Open Navigation Menu">
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>}
            <div className={`flex items-center space-x-2.5 select-none ${bare ? '' : 'cursor-pointer'}`} onClick={() => (partner ? pGo('home') : !bare && go('home'))}>
              <div className="w-7 h-7 rounded-md bg-slate-900 text-white font-bold text-xs flex items-center justify-center tracking-tight">LM</div>
              <div className="flex flex-col">
                <span className="font-bold text-sm tracking-tight text-slate-950 leading-tight">LoadMatch</span>
                <span className="text-[11px] font-medium text-slate-500 leading-none">{partner ? `🏢 ${PARTIES[partner]?.name}` : 'Every load, counted at both ends'}</span>
              </div>
            </div>
          </div>
          {partner && <nav id="partner-nav" className="hidden sm:flex items-center space-x-1">
            {pTabs.map(([id, label]) => <button key={id} id={`role-btn-${id}`} onClick={() => pGo(id)} className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${ptab === id ? 'text-slate-950 bg-slate-100 font-bold' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'}`}>{label}{pBadge(id)}</button>)}
          </nav>}
          {partner && <div className="flex items-center space-x-3 shrink-0 text-xs">
            <div className="hidden md:flex items-center space-x-1.5 text-slate-600 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-md"><MapPin className="w-3 h-3 text-slate-400" /><span className="font-medium text-slate-800">{PARTIES[partner]?.name}</span><span className="text-slate-300">•</span><span className="text-slate-500 font-normal">Demo Environment</span></div>
            <ClockChip />
            {ptab !== 'home' && <NotifyBell role={ptab} partner={partner} />}
            <SyncChip />
            {ptab !== 'home' && <span className="text-slate-700 font-semibold px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200">You: {ptab[0].toUpperCase() + ptab.slice(1)}</span>}
          </div>}
          {!bare && !partner && <nav id="role-switcher-nav" className="hidden sm:flex items-center space-x-1" aria-label="Application Role Switcher">
            {roles.map(([id, label]) => (
              <button key={id} id={`role-btn-${id}`} onClick={() => openTab(id)}
                className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${!bare && view === id ? 'text-slate-950 bg-slate-100 font-bold' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'}`}>
                {label}
                {badges[id] && <span className={`ml-1.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold text-white ${badges[id]!.cls}`}>{badges[id]!.n}</span>}
              </button>
            ))}
          </nav>}
          {!bare && !partner && <div className="flex items-center space-x-3 shrink-0 text-xs">
            <div className="hidden lg:flex items-center space-x-1.5 text-slate-600 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-md">
              <MapPin className="w-3 h-3 text-slate-400" />
              <span className="font-medium text-slate-800">{COMPANY.name}, {COMPANY.city}</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500 font-normal">Demo Environment</span>
            </div>
            <ClockChip />
            {who && <NotifyBell role={who} partner="" />}
            <SyncChip />
            {who && <button id="btn-switch-role" onClick={switchWho} className="text-slate-700 font-semibold px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 cursor-pointer" title="Demo: switch to another person">You: {WHO[who].label}</button>}
            {who === 'owner' && <button id="btn-open-settings" onClick={() => setSettingsOpen(true)} className="text-slate-600 hover:text-slate-950 font-medium px-2 py-1 rounded hover:bg-slate-100 transition-colors cursor-pointer hidden sm:inline-flex items-center space-x-1">
              <Settings2 className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden md:inline">Settings</span>
            </button>}
            <button id="btn-open-sop-guidance" onClick={() => setSopOpen(true)} className="text-slate-700 hover:text-slate-950 font-medium bg-slate-100 hover:bg-slate-200/80 border border-slate-200 px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center space-x-1.5" title="How LoadMatch is used">
              <BookOpen className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">How it works</span>
            </button>
          </div>}
        </header>

        {mobileOpen && partner && (
          <div className="sm:hidden bg-white border-b border-slate-200 px-4 py-2 space-y-1 shadow-xs z-20">
            <div className="px-3 py-1 text-[11px] font-bold text-slate-500">{PARTIES[partner]?.name}</div>
            {pTabs.map(([id, label]) => <button key={id} id={`m-role-${id}`} onClick={() => pGo(id)} className={`block w-full text-left px-3 py-2 text-xs font-semibold rounded-md cursor-pointer ${ptab === id ? 'text-slate-950 bg-slate-100 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>{label}{pBadge(id)}</button>)}
          </div>
        )}
        {mobileOpen && !bare && !partner && (
          <div className="sm:hidden bg-white border-b border-slate-200 px-4 py-2 space-y-1 shadow-xs z-20">
            {roles.map(([id, label]) => (
              <button key={id} id={`m-role-${id}`} onClick={() => openTab(id)} className={`block w-full text-left px-3 py-2 text-xs font-semibold rounded-md cursor-pointer ${view === id ? 'text-slate-950 bg-slate-100 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}>{label}{badges[id] && <span className={`ml-1.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold text-white ${badges[id]!.cls}`}>{badges[id]!.n}</span>}</button>
            ))}
            {who === 'owner' && <button id="m-settings" onClick={() => { setSettingsOpen(true); setMobileOpen(false); }} className="block w-full text-left px-3 py-2 text-xs font-semibold rounded-md text-slate-600 hover:bg-slate-50 cursor-pointer border-t border-slate-100 mt-1 pt-2">Settings (owner)</button>}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-full overflow-x-hidden">
          {link?.kind === 'r' && <Receive id={link.id} token={link.token} payload={link.payload} key={`${link.id}-${link.token}`} />}
          {link?.kind === 'c' && <CountBack id={link.id} token={link.token} payload={link.payload} onOpen={(id) => go('dispatch', { id })} />}
          {link?.kind === 'co' && <PartnerApp partyId={link.id} tab={link.token} />}
          {link?.kind === 'a' && <SenderReply id={link.id} token={link.token} />}
          {link?.kind === 'e' && <EvidenceView id={link.id} token={link.token} />}
          {!link && <>
            {(!who || view === 'home') && <Home go={go} who={who} pick={pickWho} />}
            {who && view === 'dispatch' && <Dispatch go={go} initialId={openId} key={nav} />}
            {who && view === 'owner' && <Owner go={go} initialId={openId} key={`${openId || 'list'}-${nav}`} />}
            {who && view === 'receive' && <ReceiveTab key={nav} initialAdd={openId?.startsWith('add:') ? openId.slice(4) : null} />}
            {who && view === 'staff' && <Staff go={go} key={nav} initialId={openId} />}
            {who === 'owner' && view === 'setup' && <Masters />}
            {who && view === 'accountant' && <Accountant />}
            {who && view === 'reports' && <Reports go={go} />}
          </>}
        </main>
      </div>
      {sopOpen && <SopModal onClose={() => setSopOpen(false)} />}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
