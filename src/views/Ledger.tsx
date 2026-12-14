// The accountant's grid: one row per entry, with the story behind it — what was sent and counted,
// what the sender said happened, and what the owners agreed. Used by both companies' accountants.
import React from 'react';

export type LedgerRow = {
  id: string; date: string; load: string; route: string; item: string;
  sent: number | string; counted: number | string; happened: string; agreed: string;
  entry: string; amount: string; done: boolean; onDone?: () => void; doneId?: string; rowId?: string;
};

const H = ['Date', 'Load', 'Item', 'Sent', 'Counted', 'What happened', 'What was agreed', 'Entry to make', '₹', ''];

export function LedgerGrid({ rows, id = 'ledger' }: { rows: LedgerRow[]; id?: string }) {
  if (!rows.length) return null;
  return (
    <div id={id} className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
      <table className="min-w-[680px] w-full text-[11px] leading-snug">
        <thead className="bg-slate-50 text-slate-500 text-left">
          <tr>{H.map((h, i) => <th key={i} className={`px-2 py-2 font-bold whitespace-nowrap ${i === 3 || i === 4 || i === 8 ? 'text-right' : ''}`}>{h}</th>)}</tr>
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
              <td className="px-2 py-2">{r.agreed}</td>
              <td className="px-2 py-2 font-bold">{r.entry}</td>
              <td className="px-2 py-2 text-right font-bold whitespace-nowrap">{r.amount}</td>
              <td className="px-2 py-2 text-right whitespace-nowrap">
                {r.done ? <span className="font-bold text-emerald-700">✓ Done</span>
                  : r.onDone ? <button id={r.doneId} onClick={r.onDone} className="px-2.5 py-1.5 rounded-md bg-emerald-600 text-white font-bold cursor-pointer">Mark done</button> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
