import React from 'react';
import { X, BookOpen } from 'lucide-react';

const SOPS: [string, string[]][] = [
  ['Three people use LoadMatch', [
    'Staff: one person at each unit. Sends and receives trucks. Never types: taps, photos and voice.',
    'Owner: one card per truck that needs a decision, with one suggested next step.',
    'Accountant: a to-do list of debit notes, credit notes and bills from the owner\'s decisions.',
    'A customer needs no app at first: their owner gets one WhatsApp link and saves the truck to their company. From then on every truck we send goes straight into their LoadMatch, their store counts it, and their staff can send trucks back to us the same way.',
  ]],
  ['1 · Staff: send a truck', [
    'Tap 📤 Send → choose where (🏭 our unit or 🏪 customer) → 📷 photo of the challan (items and numbers are read from it; fix with − +) → 📷 photo of the number plate → 🧑‍✈️ driver: same as last time with this truck, or 📷 photo of the licence + 🎤 he says his phone number → 📦 Start loading. Then on the truck card: ✅ Loading done → 🚚 Truck left. A truck shows under “Trucks I sent” only after it leaves.',
    'If we owe the receiver goods (missing last time), the send screen offers “Add what we owe”, ticked. That truck is marked as carrying them.',
    'Our other unit sees the truck at once under “Coming to you”. For a customer, the owner sends the count link.',
  ]],
  ['2 · Staff: receive a truck', [
    'Tap the truck under 🚚 Coming to you when it is at the gate (📍 Truck arrived → 🔢 Count).',
    '✅ All came → 📷 photo of the unloaded stack → Send to owner.',
    '⚠️ Something is wrong → 🎤 say it (“two bundles torn”) or tap − + for ❌ missing, 💔 damaged, ➕ extra → 📷 photo of the damage → Send to owner.',
    'The result is one line. The driver writes the shortage on the lorry receipt and signs.',
  ]],
  ['3 · Staff: answer the owner', [
    'When the owner asks “what happened?” about a truck you sent, tap one answer: left here (then tap the day you will send it), we loaded it all, or lost on the road.',
    '🔔 Updates shows the latest three. Problem with a truck (new truck, came back, accident)? Tap “Problem? Ask owner” on its card.',
  ]],
  ['4 · Owner: one card per truck', [
    'Difference found → ❓ Ask the sender. Our unit answers in the app. A supplier\'s owner answers from a WhatsApp link sent to the owner\'s own phone; a customer on LoadMatch answers in their app.',
    'Their answer, with their own date, comes back with ONE suggested step, e.g. “Our unit sends it in the next truck · by Sun 29 Nov”. Other options: plain choices (next truck, transporter pays, supplier pays, we take the loss).',
    'When the truck carrying the owed goods is counted, the card says so: ✓ Accept. The accountant then notes it on the first bill.',
    'Only 3 things show at a time; “Show more” for the rest. Tap any truck (underlined, ›) to read it: truck, driver, each step with its time, items sent and counted, photos.',
    '📅 Every promise has a date. Both owners are reminded the day before and on the day; after it, the card shows Late.',
    'Extra goods and accidents get a suggestion straight away. Anything that costs money goes to the accountant.',
    'The number on Owner counts only what needs you now. Once you ask or decide, the card moves to “⏳ Waiting for others” and the number goes down; it comes back when they answer, the goods arrive, or the promised day comes.',
    'Staff requests: Yes or No, with a note. Things with nothing to do are under “Also today”.',
  ]],
  ['5 · Accountant', [
    'One grid: each debit note, credit note or bill the owner\'s decisions need, with party and amount. Enter it in Tally, then tap “Mark entered”; the row shows Done.',
    'The report to print and one Tally file with all stock entries.',
  ]],
  ['Prototype note', [
    'Reading the challan, the number plate and voice is simulated with demo data. In a real build: a photo-reading model, plate OCR and speech-to-text in Kannada, Hindi and Telugu, always confirmed by the staff member.',
  ]],
];

export default function SopModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <div className="flex items-center space-x-2 text-sm font-bold text-slate-900"><BookOpen className="w-4 h-4 text-amber-600" /><span>How LoadMatch is used</span></div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 cursor-pointer" aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-4 text-xs">
          {SOPS.map(([h, items]) => (
            <div key={h} className="space-y-1.5">
              <div className="font-bold text-slate-900">{h}</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 leading-relaxed">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
