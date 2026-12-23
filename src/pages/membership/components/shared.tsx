import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export const taka = (n: number) => `৳${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
export const when = (d: string | null) =>
  d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) : '—';
export const errorText = (e: unknown, fallback: string) => (e as { data?: { message?: string } })?.data?.message || fallback;

export type Notice = { ok: boolean; text: string } | null;
export const NoticeBar: React.FC<{ notice: Notice }> = ({ notice }) =>
  notice ? (
    <div
      role="status"
      className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center gap-2 ${
        notice.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'
      }`}
    >
      {notice.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
      <span>{notice.text}</span>
    </div>
  ) : null;

export const inputClass =
  'h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-dark outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50 disabled:text-slate-400';
export const cardClass = 'bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]';
