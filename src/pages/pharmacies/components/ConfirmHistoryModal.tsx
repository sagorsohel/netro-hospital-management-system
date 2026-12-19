import React, { useState } from 'react';
import { X, History, Loader2, UserCheck } from 'lucide-react';
import { useGetConfirmHistoryQuery } from '../../../store/api/deliveryApi';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  pharmacyId: number | null;
  pharmacyName?: string;
}

const dhakaYmd = (offsetDays = 0) => new Date(Date.now() + 6 * 3600 * 1000 - offsetDays * 86400000).toISOString().slice(0, 10);
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Which staff member confirmed which app order, how fast, and a count per person. */
export const ConfirmHistoryModal: React.FC<Props> = ({ isOpen, onClose, pharmacyId, pharmacyName }) => {
  const [from, setFrom] = useState(dhakaYmd(6));
  const [to, setTo] = useState(dhakaYmd(0));
  const [staffId, setStaffId] = useState<string>('');
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching } = useGetConfirmHistoryQuery(
    { pharmacyId: pharmacyId || undefined, from, to, staffId: staffId || undefined, page },
    { skip: !isOpen }
  );
  if (!isOpen) return null;
  const rows = data?.data || [];
  const byStaff = data?.byStaff || [];
  const totalPages = data?.pagination?.totalPages || 1;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-slate-100">
        <button
          onClick={onClose}
          type="button"
          className="absolute right-4 top-4 h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-dark hover:bg-slate-100 cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="p-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-dark">Who confirmed app orders</h3>
              <p className="text-xs text-slate-500">{pharmacyName || 'Main branch'} · the first staff member to confirm each order</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <label className="text-[11px] font-bold text-slate-600">
              From
              <input type="date" value={from} onChange={(e) => (setFrom(e.target.value), setPage(1))} className="mt-1 block h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
            </label>
            <label className="text-[11px] font-bold text-slate-600">
              To
              <input type="date" value={to} onChange={(e) => (setTo(e.target.value), setPage(1))} className="mt-1 block h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
            </label>
            {staffId && (
              <button type="button" onClick={() => (setStaffId(''), setPage(1))} className="h-9 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 cursor-pointer">
                Show all staff
              </button>
            )}
            {isFetching && <Loader2 className="h-4 w-4 animate-spin text-slate-400 mb-2.5" />}
          </div>

          {byStaff.length > 0 && !staffId && (
            <div className="mt-4 flex flex-wrap gap-2">
              {byStaff.map((s) => (
                <button
                  key={s.actorId || s.actorName || 'x'}
                  type="button"
                  onClick={() => (setStaffId(s.actorId || ''), setPage(1))}
                  className="text-left px-3 py-2 rounded-2xl bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 cursor-pointer"
                >
                  <div className="text-xs font-black text-dark flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> {s.actorName || 'Unknown'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {s.count} order{s.count === 1 ? '' : 's'}
                    {s.avgMinutes !== null ? ` · avg ${s.avgMinutes} min` : ''}
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 rounded-2xl border border-slate-100 overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left font-bold px-3 py-2">Confirmed</th>
                  <th className="text-left font-bold px-3 py-2">Order</th>
                  <th className="text-left font-bold px-3 py-2">Customer</th>
                  <th className="text-left font-bold px-3 py-2">Confirmed by</th>
                  <th className="text-right font-bold px-3 py-2">After</th>
                  <th className="text-right font-bold px-3 py-2">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      <Loader2 className="h-5 w-5 animate-spin inline" />
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No confirmed orders in these dates.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">{when(r.createdAt)}</td>
                      <td className="px-3 py-2 font-mono">#{r.orderNo}</td>
                      <td className="px-3 py-2">{r.customerName || '—'}</td>
                      <td className="px-3 py-2 font-bold text-dark">
                        {r.actorName || '—'}
                        {r.actorType === 'admin' && <span className="ml-1 text-[10px] font-normal text-slate-400">(hospital admin)</span>}
                      </td>
                      <td className="px-3 py-2 text-right">{r.minutesSinceOrder !== null ? `${r.minutesSinceOrder} min` : '—'}</td>
                      <td className="px-3 py-2 text-right font-mono">{r.total ? `৳${Number(r.total).toFixed(0)}` : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="mt-3 flex justify-end items-center gap-2 text-xs">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="h-8 px-3 rounded-lg bg-slate-100 disabled:opacity-40 cursor-pointer">
                Previous
              </button>
              <span className="text-slate-500">
                {page} / {totalPages}
              </span>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="h-8 px-3 rounded-lg bg-slate-100 disabled:opacity-40 cursor-pointer">
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
