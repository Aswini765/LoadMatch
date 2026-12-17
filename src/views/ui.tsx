import React, { useEffect, useRef, useState } from 'react';
import { readableText, speakLines, stopSpeaking, SPEAK_TEXT, type SpeakLang } from '../lib/speak.ts';
import { STATUS_META, useStore } from '../store.tsx';
import { LANGS, kindWord } from '../i18n.ts';
import { savePhotos, photoData, openPhoto, type PhotoRef } from '../lib/photos.ts';
import { Camera as CameraIcon, FileImage } from 'lucide-react';

export type Go = (v: string, opts?: { id?: string | null }) => void;

export function StatusBadge({ status }: { status: string }) {
  const m = STATUS_META[status];
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border whitespace-nowrap ${m.cls}`}>{m.label.toUpperCase()}</span>;
}

export function Panel({ eyebrow, title, right, children, className = '' }: { eyebrow: string; title: string; right?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-4 ${className}`}>
      <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">{eyebrow}</span>
          <h2 className="text-sm font-bold text-slate-900 mt-0.5">{title}</h2>
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">{title}</h1>
        <p className="text-xs text-slate-500 mt-0.5">{sub}</p>
      </div>
      {right}
    </div>
  );
}

// ---------- phone screens (dispatch staff, receiver) ----------

export const savedLang = () => { try { return localStorage.getItem('loadmatch-lang') || 'en'; } catch { return 'en'; } };
export const saveLang = (l: string) => { try { localStorage.setItem('loadmatch-lang', l); } catch { /* ignore */ } };

// 🔊 Reads the screen below aloud in the chosen language; tap again to stop. Stops when the language or screen changes.
function SpeakButton({ lang, target }: { lang: string; target: React.RefObject<HTMLDivElement | null> }) {
  const l = (['en', 'hi', 'kn', 'te'].includes(lang) ? lang : 'en') as SpeakLang;
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { stopSpeaking(); setOn(false); setMsg(''); }, [lang]);
  useEffect(() => () => stopSpeaking(), []);
  const toggle = async () => {
    if (on) { stopSpeaking(); setOn(false); return; }
    setMsg('');
    const lines = target.current ? readableText(target.current) : [];
    const r = await speakLines(lines, l, () => setOn(false));
    if (r === 'ok') setOn(true);
    else setMsg(SPEAK_TEXT[r === 'no_voice' ? 'noVoice' : 'unsupported'][l]);
  };
  return (
    <div className="flex items-center gap-2 min-w-0">
      <button id="btn-speak" onClick={toggle} aria-label={SPEAK_TEXT[on ? 'stop' : 'read'][l]}
        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border shadow-2xs ${on ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-800 border-slate-300'}`}>
        <span aria-hidden>{on ? '⏹' : '🔊'}</span>{SPEAK_TEXT[on ? 'stop' : 'read'][l]}
      </button>
      {msg && <span id="speak-msg" className="text-[10px] leading-tight text-amber-800 font-semibold">{msg}</span>}
    </div>
  );
}

export function PhoneFrame({ title, sub, lang, setLang, children }: { title: string; sub: string; lang: string; setLang: (l: string) => void; children?: React.ReactNode }) {
  const { state } = useStore();
  const langs = Object.keys(LANGS).filter((l) => l === 'en' || state.settings.languages[l] !== false);
  const body = useRef<HTMLDivElement>(null);
  return (
    <div className="w-full flex flex-col items-center justify-start pb-12 px-2 sm:px-4">
      <div className="w-full max-w-[440px] bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden flex flex-col min-h-[560px]">
        <div className="bg-emerald-800 text-white px-4 py-3 flex items-center space-x-2.5 shadow-xs">
          <div className="w-9 h-9 rounded-full bg-emerald-600 border border-emerald-400/40 flex items-center justify-center font-bold text-xs text-white">LM</div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white tracking-wide truncate">{title}</div>
            <div className="text-[11px] text-emerald-200 truncate">{sub}</div>
          </div>
        </div>
        <div data-noread className="bg-slate-100 px-3 py-1.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <SpeakButton lang={lang} target={body} />
          <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 shadow-2xs">
            {langs.map((l) => (
              <button key={l} id={`lang-${l}`} onClick={() => setLang(l)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${lang === l ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}>{LANGS[l].label}</button>
            ))}
          </div>
        </div>
        <div ref={body} className="p-4 sm:p-5 space-y-4 bg-white flex-1 flex flex-col">{children}</div>
      </div>
    </div>
  );
}

export function Note({ tone = 'info', children }: { tone?: string; children?: React.ReactNode }) {
  const cls = tone === 'warn' ? 'bg-amber-50 border-amber-200 text-amber-950' : tone === 'stop' ? 'bg-rose-50 border-rose-200 text-rose-950' : tone === 'go' ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-slate-50 border-slate-200 text-slate-800';
  return <div className={`rounded-xl p-3 text-xs font-semibold leading-relaxed border shadow-2xs ${cls}`}>{children}</div>;
}

export const shareWhatsApp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const appLink = (path: string) => `${window.location.origin}${window.location.pathname}${path}`;
export const newToken = () => { const a = new Uint8Array(9); crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 14); };

// ---------- photos of papers and damage ----------

export function PhotoStrip({ photos, onAdd, kinds, label, lang = 'en' }: { photos: PhotoRef[]; onAdd?: (refs: PhotoRef[]) => void; kinds?: string[]; label?: string; lang?: string }) {
  const [kind, setKind] = React.useState(kinds?.[0] || 'document');
  const [busy, setBusy] = React.useState(false);
  return (
    <div className="space-y-1.5">
      {onAdd && (
        <div className="flex items-center gap-2">
          {kinds && kinds.length > 1 && (
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="p-2 rounded-lg border border-slate-300 bg-white text-xs">{kinds.map((k) => <option key={k} value={k}>{kindWord(k, lang)}</option>)}</select>
          )}
          <label className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-xs font-bold text-slate-700 cursor-pointer">
            <CameraIcon className="w-4 h-4" />{busy ? '…' : label || 'Add photo'}
            <input type="file" accept="image/*" capture="environment" multiple className="hidden"
              onChange={async (e) => { setBusy(true); const refs = await savePhotos(e.target.files, kind); setBusy(false); e.target.value = ''; if (refs.length) onAdd(refs); }} />
          </label>
        </div>
      )}
      {photos.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {photos.map((p) => {
            const data = photoData(p.id);
            return (
              <button key={p.id} type="button" onClick={() => openPhoto(p.id)} title={`${p.kind}: ${p.name}`} className="w-16 text-left cursor-pointer">
                {data ? <img src={data} alt={p.kind} className="w-16 h-16 object-cover rounded-lg border border-slate-200" />
                  : <span className="w-16 h-16 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-center"><FileImage className="w-4 h-4 text-slate-400" /><span className="text-[8px] leading-tight text-slate-400 px-0.5">on the phone that took it</span></span>}
                <span className="block text-[9px] text-slate-500 truncate mt-0.5">{kindWord(p.kind, lang)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
