// The accountant's grid, used by both companies' accountants. One row for each entry an owner's decision
// sent to the accountant: the story (sent, counted, what happened), the decision and its date, the amount,
// and one action: Mark entered. Once tapped the row says Done.
import React from 'react';

export type LedgerRow = {
  id: string; rowId?: string; date: string; load: string; route: string; item: string;
  sent: number | string; counted: number | string; happened: string; decision: string; entry: string; by: string;
  amount: string; done: boolean; onDone?: () => void; doneId?: string;
};

// the Status column stays in view on a phone, where the grid scrolls sideways
const STICKY = 'sticky right-0 shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]';
const H = ['Decided', 'Load', 'Item', 'Sent', 'Counted', 'What happened', 'Decision', 'By when', '₹', 'Status'];

export function LedgerGrid({ rows, id = 'ledger' }: { rows: LedgerRow[]; id?: string }) {
  if (!rows.length) return null;
  return (
    <div id={id} className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
      <table className="min-w-[880px] w-full text-[11px] leading-snug">
        <thead className="bg-slate-50 text-slate-500 text-left">
          <tr>{H.map((h, i) => <th key={i} className={`px-2 py-2 font-bold whitespace-nowrap ${i === 3 || i === 4 || i === 8 ? 'text-right' : ''} ${i === H.length - 1 ? STICKY + ' bg-slate-50' : ''}`}>{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.id} id={r.rowId || `row-${r.id}`} className={r.done ? 'text-slate-400' : 'text-slate-800'}>
              <td className="px-2 py-2 whitespace-nowrap">{r.date}</td>
              <td className="px-2 py-2"><span className="font-bold whitespace-nowrap">{r.load}</span><span className="block text-[10px] text-slate-500">{r.route}</span></td>
              <td className="px-2 py-2">{r.item}</td>
              <td className="px-2 py-2 text-right">{r.sent}</td>
              <td className="px-2 py-2 text-right">{r.counted}</td>
              <td className="px-2 py-2">{r.happened}</td>
              <td className="px-2 py-2"><span className="font-semibold">{r.decision}</span><span className="block text-[10px] text-slate-500">In Tally: {r.entry}</span></td>
              <td className="px-2 py-2 whitespace-nowrap">{r.by}</td>
              <td className="px-2 py-2 text-right font-bold whitespace-nowrap">{r.amount}</td>
              <td className={`px-2 py-2 whitespace-nowrap bg-white ${STICKY}`}>
                {r.done ? <span className="font-bold text-emerald-700">✓ Done</span>
                  : <button id={r.doneId} onClick={r.onDone} className="px-2.5 py-1.5 rounded-md bg-emerald-600 text-white font-bold cursor-pointer">Mark entered</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
