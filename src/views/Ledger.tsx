// The accountant's grid: one row for every decision, from the day the owner decides. It shows the story
// (sent, counted, what the sender said), the decision and its date, and what the accountant does now.
// Used by both companies' accountants.
import React from 'react';

export type LedgerRow = {
  id: string; rowId?: string; date: string; load: string; route: string; item: string;
  sent: number | string; counted: number | string; happened: string; decision: string; by: string;
  status: string; tone: 'todo' | 'wait' | 'late' | 'done'; amount: string;
  onDone?: () => void; doneId?: string;
};

const H = ['Decided', 'Load', 'Item', 'Sent', 'Counted', 'What happened', 'Decision', 'By when', '₹', 'Status', ''];
const TONE: Record<string, string> = {
  todo: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  wait: 'bg-sky-50 text-sky-900 border-sky-200',
  late: 'bg-rose-50 text-rose-900 border-rose-200',
  done: 'bg-slate-50 text-slate-500 border-slate-200',
};

export function LedgerGrid({ rows, id = 'ledger' }: { rows: LedgerRow[]; id?: string }) {
  if (!rows.length) return null;
  return (
    <div id={id} className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
      <table className="min-w-[880px] w-full text-[11px] leading-snug">
        <thead className="bg-slate-50 text-slate-500 text-left">
          <tr>{H.map((h, i) => <th key={i} className={`px-2 py-2 font-bold whitespace-nowrap ${i === 3 || i === 4 || i === 8 ? 'text-right' : ''}`}>{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.id} id={r.rowId || `row-${r.id}`} className={r.tone === 'done' ? 'text-slate-400' : 'text-slate-800'}>
              <td className="px-2 py-2 whitespace-nowrap">{r.date}</td>
              <td className="px-2 py-2"><span className="font-bold whitespace-nowrap">{r.load}</span><span className="block text-[10px] text-slate-500">{r.route}</span></td>
              <td className="px-2 py-2">{r.item}</td>
              <td className="px-2 py-2 text-right">{r.sent}</td>
              <td className="px-2 py-2 text-right">{r.counted}</td>
              <td className="px-2 py-2">{r.happened}</td>
              <td className="px-2 py-2 font-semibold">{r.decision}</td>
              <td className="px-2 py-2 whitespace-nowrap">{r.by}</td>
              <td className="px-2 py-2 text-right font-bold whitespace-nowrap">{r.amount}</td>
              <td className="px-2 py-2 min-w-[150px]"><span className={`inline-block rounded-md border px-1.5 py-1 font-semibold ${TONE[r.tone]}`}>{r.status}</span></td>
              <td className="px-2 py-2 text-right whitespace-nowrap">
                {r.onDone && <button id={r.doneId} onClick={r.onDone} className="px-2.5 py-1.5 rounded-md bg-emerald-600 text-white font-bold cursor-pointer">Mark done</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
