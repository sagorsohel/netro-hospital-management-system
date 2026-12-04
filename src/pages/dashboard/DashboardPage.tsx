import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarClock,
  Coins,
  Cpu,
  CreditCard,
  FlaskConical,
  Loader2,
  PieChart,
  Receipt,
  Scissors,
  Stethoscope,
  Store,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useAppSelector } from '../../store/hooks';
import { useGetHospitalDashboardQuery, type HospitalDashboard } from '../../store/api/dashboardApi';
import { useGetDoctorSerialsQuery } from '../../store/api/serialApi';

/* ---------------- helpers ---------------- */

const n = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};
const tk = (v: unknown) => `৳${n(v).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const signedTk = (v: number) => `${v < 0 ? '−' : ''}${tk(Math.abs(v))}`;
const short = (v: number) => {
  const a = Math.abs(v);
  const s =
    a >= 10000000 ? `${(a / 10000000).toFixed(1)}Cr` : a >= 100000 ? `${(a / 100000).toFixed(1)}L` : a >= 1000 ? `${(a / 1000).toFixed(a >= 10000 ? 0 : 1)}k` : `${Math.round(a)}`;
  return `${v < 0 ? '−' : ''}${s}`;
};
const monthShort = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short' });
};
const dayLabel = (key: string) => new Date(`${key}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—');
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
const localYmd = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const PALETTE = ['#10b981', '#38bdf8', '#f59e0b', '#a78bfa', '#fb7185', '#2dd4bf', '#94a3b8', '#facc15'];

/* ---------------- building blocks ---------------- */

const Card: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div className={`rounded-3xl border border-slate-100/80 bg-white/90 shadow-[0_2px_16px_rgba(15,23,42,0.04)] ${className}`}>{children}</div>
);

const Title: React.FC<{ icon: React.ElementType; title: string; hint?: string; to?: string; link?: string; tone?: string }> = ({
  icon: Icon,
  title,
  hint,
  to,
  link,
  tone = 'bg-emerald-50 text-emerald-600',
}) => (
  <div className="flex items-start justify-between gap-2 mb-3">
    <div className="flex items-center gap-2.5">
      <span className={`h-8 w-8 rounded-xl flex items-center justify-center ${tone}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <h3 className="text-[13px] font-black text-slate-800 leading-tight">{title}</h3>
        {hint && <p className="text-[10.5px] text-slate-400">{hint}</p>}
      </div>
    </div>
    {to && (
      <Link to={to} className="text-[11px] font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1 shrink-0 mt-1">
        {link || 'View all'} <ArrowRight className="h-3 w-3" />
      </Link>
    )}
  </div>
);

const Donut: React.FC<{ data: { label: string; value: number; color: string }[]; center: React.ReactNode; empty?: string; money?: boolean }> = ({
  data,
  center,
  empty,
  money = true,
}) => {
  const total = data.reduce((a, d) => a + Math.max(0, d.value), 0);
  const [hover, setHover] = useState<number | null>(null);
  if (total <= 0) return <p className="text-xs text-slate-400 py-10 text-center">{empty || 'No data yet.'}</p>;
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const fmt = (v: number) => (money ? tk(v) : v.toLocaleString());
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0">
        <svg viewBox="0 0 140 140" className="h-36 w-36 -rotate-90">
          <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="18" />
          {data.map((d, i) => {
            const len = (Math.max(0, d.value) / total) * C;
            const el = (
              <circle
                key={d.label}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke={d.color}
                strokeWidth={hover === i ? 22 : 18}
                strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
                strokeDashoffset={-offset}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                style={{ transition: 'stroke-width .15s' }}
              />
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
          {hover !== null ? (
            <>
              <span className="text-[10px] text-slate-400 leading-tight">{data[hover].label}</span>
              <span className="text-sm font-black font-mono">{fmt(data[hover].value)}</span>
              <span className="text-[10px] text-slate-400">{((data[hover].value / total) * 100).toFixed(0)}%</span>
            </>
          ) : (
            center
          )}
        </div>
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        {data.map((d, i) => (
          <div
            key={d.label}
            className={`flex items-center gap-2 text-[11.5px] rounded-lg px-1.5 py-0.5 ${hover === i ? 'bg-slate-50' : ''}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: d.color }} />
            <span className="flex-1 min-w-0 truncate text-slate-600">{d.label}</span>
            <span className="font-mono font-semibold text-slate-800">{money ? short(d.value) : d.value.toLocaleString()}</span>
            <span className="text-[10px] text-slate-400 w-8 text-right">{((Math.max(0, d.value) / total) * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const HBars: React.FC<{ rows: { label: string; value: number; sub?: string; color?: string }[]; empty: string; money?: boolean }> = ({ rows, empty, money = true }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-xs text-slate-400 py-8 text-center">{empty}</p>;
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={r.label}>
          <div className="flex justify-between gap-2 text-[11.5px]">
            <span className="font-semibold text-slate-700 truncate">{r.label}</span>
            <span className="font-mono font-bold text-slate-800 shrink-0">{money ? tk(r.value) : r.value.toLocaleString()}</span>
          </div>
          {r.sub && <div className="text-[10px] text-slate-400">{r.sub}</div>}
          <div className="h-2 rounded-full bg-slate-100 mt-1 overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, background: r.color || PALETTE[i % PALETTE.length] }} />
          </div>
        </div>
      ))}
    </div>
  );
};

/** Smooth area chart: income vs expense per day */
const AreaChart: React.FC<{ data: HospitalDashboard['daily'] }> = ({ data }) => {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = 210;
  const padL = 40;
  const padR = 8;
  const padT = 10;
  const padB = 22;
  const max = Math.max(1, ...data.map((d) => Math.max(d.income, d.expense)));
  const x = (i: number) => padL + (i * (W - padL - padR)) / Math.max(1, data.length - 1);
  const y = (v: number) => padT + ((max - v) / max) * (H - padT - padB);
  const path = (key: 'income' | 'expense') =>
    data
      .map((d, i) => {
        if (i === 0) return `M ${x(i)} ${y(d[key])}`;
        const cx = (x(i - 1) + x(i)) / 2;
        return `C ${cx} ${y(data[i - 1][key])}, ${cx} ${y(d[key])}, ${x(i)} ${y(d[key])}`;
      })
      .join(' ');
  if (!data.some((d) => d.income || d.expense)) return <p className="text-xs text-slate-400 py-16 text-center">No money in or out in the last 30 days.</p>;
  const inc = path('income');
  const ex = path('expense');
  const base = y(0);
  const h = hover !== null ? data[hover] : null;
  const slotW = (W - padL - padR) / data.length;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="hIncome" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hExpense" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[max, max / 2, 0].map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#f1f5f9" />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#94a3b8">
              {short(t)}
            </text>
          </g>
        ))}
        <path d={`${inc} L ${x(data.length - 1)} ${base} L ${x(0)} ${base} Z`} fill="url(#hIncome)" />
        <path d={`${ex} L ${x(data.length - 1)} ${base} L ${x(0)} ${base} Z`} fill="url(#hExpense)" />
        <path d={inc} fill="none" stroke="#10b981" strokeWidth="2.5" />
        <path d={ex} fill="none" stroke="#fb7185" strokeWidth="2" strokeDasharray="5 4" />
        {data.map((d, i) =>
          i % 5 === 0 || i === data.length - 1 ? (
            <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#94a3b8">
              {dayLabel(d.date)}
            </text>
          ) : null
        )}
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - padB} stroke="#cbd5e1" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(h.income)} r="4.5" fill="#10b981" stroke="white" strokeWidth="2" />
            <circle cx={x(hover)} cy={y(h.expense)} r="4" fill="#fb7185" stroke="white" strokeWidth="2" />
          </g>
        )}
        {data.map((d, i) => (
          <rect key={`h-${d.date}`} x={x(i) - slotW / 2} y={padT} width={slotW} height={H - padT - padB} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
      </svg>
      {h && (
        <div className="absolute top-0 right-0 rounded-xl bg-slate-800 text-white text-[11px] px-3 py-2 shadow-lg pointer-events-none space-y-0.5">
          <div className="font-bold">{new Date(`${h.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })}</div>
          <div className="text-emerald-300">
            Income {tk(h.income)} <span className="text-slate-400">(lab {short(h.diagnostic)} · IPD {short(h.admission)})</span>
          </div>
          <div className="text-rose-300">Expense {tk(h.expense)}</div>
          <div>{h.newPatients} new patient(s)</div>
        </div>
      )}
    </div>
  );
};

/** 12-month grouped bars: income vs expense */
const MonthBars: React.FC<{ data: HospitalDashboard['monthly'] }> = ({ data }) => {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = 200;
  const padL = 40;
  const padB = 22;
  const padT = 8;
  const max = Math.max(1, ...data.map((d) => Math.max(d.income, d.expense)));
  const y = (v: number) => padT + ((max - v) / max) * (H - padT - padB);
  const zero = y(0);
  const slot = (W - padL) / data.length;
  const bw = Math.min(16, slot * 0.3);
  const h = hover !== null ? data[hover] : null;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-52" onMouseLeave={() => setHover(null)}>
        {[max, max / 2, 0].map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#e2e8f0' : '#f1f5f9'} />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#94a3b8">
              {short(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + i * slot + slot / 2;
          const dim = hover !== null && hover !== i;
          return (
            <g key={d.month} onMouseEnter={() => setHover(i)}>
              <rect x={padL + i * slot} y={padT} width={slot} height={H - padT - padB} fill={hover === i ? '#f8fafc' : 'transparent'} rx={8} />
              <rect x={cx - bw - 1} y={y(d.income)} width={bw} height={Math.max(1.5, zero - y(d.income))} rx={5} fill="#10b981" opacity={dim ? 0.5 : 1} />
              <rect x={cx + 1} y={y(d.expense)} width={bw} height={Math.max(1.5, zero - y(d.expense))} rx={5} fill="#fda4af" opacity={dim ? 0.5 : 1} />
              <text x={cx} y={H - 6} textAnchor="middle" fontSize="10" fill="#94a3b8">
                {monthShort(d.month)}
              </text>
            </g>
          );
        })}
      </svg>
      {h && (
        <div className="absolute top-0 right-0 rounded-xl bg-slate-800 text-white text-[11px] px-3 py-2 shadow-lg pointer-events-none space-y-0.5">
          <div className="font-bold">{new Date(`${h.month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div>
          <div className="text-emerald-300">
            Income {tk(h.income)} <span className="text-slate-400">(lab {short(h.diagnostic)} · IPD {short(h.admission)})</span>
          </div>
          <div className="text-rose-300">Expense {tk(h.expense)}</div>
          <div className={h.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
            {h.net >= 0 ? 'Surplus' : 'Deficit'} {tk(Math.abs(h.net))}
          </div>
        </div>
      )}
    </div>
  );
};

/** small vertical bars: new patients per day */
const MiniBars: React.FC<{ values: number[]; color?: string }> = ({ values, color = '#38bdf8' }) => {
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-end gap-[3px] h-16">
      {values.map((v, i) => (
        <div key={i} className="flex-1 rounded-t" style={{ height: `${Math.max(4, (v / max) * 100)}%`, background: v ? color : '#e2e8f0' }} title={`${v}`} />
      ))}
    </div>
  );
};

/* ---------------- page ---------------- */

export const DashboardPage: React.FC = () => {
  const user = useAppSelector((s) => s.auth.user);
  const { data, isLoading, isError, refetch, isFetching } = useGetHospitalDashboardQuery(undefined, { refetchOnMountOrArgChange: 30 });
  const d = data?.data;
  const todayStr = useMemo(localYmd, []);
  // serials are kept in this browser; count today's queue here
  const { data: serialsData } = useGetDoctorSerialsQuery({ date: todayStr });
  const serials = serialsData?.data || [];
  const serialStats = {
    total: serials.length,
    waiting: serials.filter((s) => s.status === 'Waiting').length,
    inside: serials.filter((s) => s.status === 'In Consultation').length,
    done: serials.filter((s) => s.status === 'Completed').length,
  };

  const last30 = useMemo(
    () =>
      (d?.daily || []).reduce(
        (a, x) => ({ income: a.income + x.income, expense: a.expense + x.expense, patients: a.patients + x.newPatients }),
        { income: 0, expense: 0, patients: 0 }
      ),
    [d]
  );
  const dateText = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div className="max-w-[1600px] mx-auto pb-10 text-slate-800">
      <div className="rounded-[2rem] bg-gradient-to-b from-emerald-50/70 via-sky-50/40 to-transparent p-3 sm:p-4 space-y-4">
        {/* Slim header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-white/85 border border-white px-4 py-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-10 w-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black shrink-0">
              {(user?.name || 'A').slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-black truncate">
                {greeting()}, {user?.name?.split(/[\s/]/)[0] || 'there'} 👋
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Netro Adhunik Eye Hospital · {dateText}
                {d && (
                  <>
                    {' · '}
                    <span className="font-semibold text-emerald-700">today {tk(d.today.income)} in</span> · {d.today.newPatients} new patients
                  </>
                )}
                {isFetching && !isLoading && <span className="text-slate-400"> · updating…</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { to: '/serials', label: 'Doctor serial', icon: CalendarClock, primary: true },
              { to: '/admissions/new', label: 'Admission POS', icon: BedDouble },
              { to: '/tests/pos', label: 'Lab & Test POS', icon: FlaskConical },
              { to: '/expenses/new', label: 'Add expense', icon: Wallet },
            ].map((b) => (
              <Link
                key={b.to}
                to={b.to}
                className={`h-9 px-3.5 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 ${
                  b.primary ? 'bg-primary hover:bg-primary-hover text-white shadow-sm shadow-primary/20' : 'bg-white border border-slate-200 hover:border-emerald-300 text-slate-700'
                }`}
              >
                <b.icon className="h-3.5 w-3.5" /> {b.label}
              </Link>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="h-80 flex items-center justify-center text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : isError || !d ? (
          <Card className="p-6 text-center">
            <AlertTriangle className="h-6 w-6 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold mt-2">Could not load the dashboard.</p>
            <p className="text-xs text-slate-500 mt-1">If you just updated the backend, restart it once.</p>
            <button type="button" onClick={() => refetch()} className="mt-3 text-xs font-bold text-emerald-700 hover:underline cursor-pointer">
              Try again
            </button>
          </Card>
        ) : (
          <>
            {/* Money KPIs */}
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">Money · all time</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  {
                    icon: Coins,
                    label: 'Total income',
                    value: tk(d.totals.income),
                    sub: `this month ${tk(d.thisMonth.income)}`,
                    bg: 'from-emerald-50',
                    ring: 'border-emerald-100',
                    chip: 'bg-emerald-100 text-emerald-700',
                    tone: 'text-slate-900',
                    to: '/tests/invoices',
                  },
                  {
                    icon: Receipt,
                    label: 'Total expenses',
                    value: tk(d.totals.expense),
                    sub: `this month ${tk(d.thisMonth.expense)} · ${d.totals.expenseEntries} entries`,
                    bg: 'from-rose-50',
                    ring: 'border-rose-100',
                    chip: 'bg-rose-100 text-rose-600',
                    tone: 'text-rose-600',
                    to: '/expenses',
                  },
                  {
                    icon: d.totals.net >= 0 ? ArrowUpRight : ArrowDownRight,
                    label: d.totals.net >= 0 ? 'Net surplus' : 'Net deficit',
                    value: tk(Math.abs(d.totals.net)),
                    sub: `income − expenses · this month ${signedTk(d.thisMonth.net)}`,
                    bg: d.totals.net >= 0 ? 'from-sky-50' : 'from-rose-50',
                    ring: d.totals.net >= 0 ? 'border-sky-100' : 'border-rose-100',
                    chip: d.totals.net >= 0 ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-600',
                    tone: d.totals.net >= 0 ? 'text-sky-700' : 'text-rose-600',
                    to: '/expenses',
                  },
                  {
                    icon: AlertTriangle,
                    label: 'Patients still owe',
                    value: tk(d.totals.due),
                    sub: `lab ${tk(d.diagnostic.due)} · admissions ${tk(d.admissions.due)}`,
                    bg: 'from-amber-50',
                    ring: 'border-amber-100',
                    chip: 'bg-amber-100 text-amber-700',
                    tone: d.totals.due > 0 ? 'text-amber-700' : 'text-slate-900',
                    to: '/admissions',
                  },
                ].map((k) => (
                  <Link key={k.label} to={k.to} className="group">
                    <div className={`h-full rounded-3xl border ${k.ring} bg-gradient-to-br ${k.bg} to-white p-4 transition group-hover:shadow-[0_6px_24px_rgba(15,23,42,0.06)]`}>
                      <div className="flex items-center justify-between">
                        <span className={`h-9 w-9 rounded-2xl flex items-center justify-center ${k.chip}`}>
                          <k.icon className="h-4.5 w-4.5" />
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500" />
                      </div>
                      <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500 mt-3">{k.label}</div>
                      <div className={`text-2xl font-black font-mono ${k.tone}`}>{k.value}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">{k.sub}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Hospital totals */}
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">Hospital at a glance</div>
              <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
                {[
                  { icon: Users, label: 'Patients', value: d.totals.patients.toLocaleString(), sub: `+${d.thisMonth.newPatients} this month`, chip: 'bg-sky-50 text-sky-600', to: '/patients' },
                  { icon: Stethoscope, label: 'Doctors', value: d.totals.doctors, sub: `${d.totals.activeDoctors} active`, chip: 'bg-emerald-50 text-emerald-600', to: '/doctors' },
                  { icon: Building2, label: 'Departments', value: d.totals.departments, sub: 'services', chip: 'bg-violet-50 text-violet-600', to: '/departments' },
                  { icon: UserPlus, label: 'Staff', value: d.totals.staff, sub: `${d.totals.activeStaff} working`, chip: 'bg-amber-50 text-amber-600', to: '/staff' },
                  {
                    icon: BedDouble,
                    label: 'Beds in use',
                    value: `${d.beds.occupied}/${d.beds.total}`,
                    sub: `${d.beds.total ? Math.round((d.beds.occupied / d.beds.total) * 100) : 0}% · ${d.beds.rooms} rooms`,
                    chip: 'bg-rose-50 text-rose-500',
                    to: '/admissions',
                  },
                  { icon: Cpu, label: 'Equipment', value: d.equipment.items, sub: `${short(d.equipment.value)} value`, chip: 'bg-teal-50 text-teal-600', to: '/equipment' },
                  { icon: PieChart, label: 'Shareholders', value: d.shareholders.count, sub: `${short(d.shareholders.invested)} invested`, chip: 'bg-indigo-50 text-indigo-600', to: '/shareholders' },
                  { icon: Store, label: 'Pharmacies', value: d.pharmacy.pharmacies, sub: `${short(d.pharmacy.sales)} sales`, chip: 'bg-lime-50 text-lime-700', to: '/pharmacies' },
                ].map((t) => (
                  <Link key={t.label} to={t.to}>
                    <Card className="p-3.5 h-full hover:border-emerald-200 transition">
                      <div className="flex items-center gap-2">
                        <span className={`h-7 w-7 rounded-lg flex items-center justify-center ${t.chip}`}>
                          <t.icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 leading-tight">{t.label}</span>
                      </div>
                      <div className="text-xl font-black font-mono mt-1.5 text-slate-900">{t.value}</div>
                      <div className="text-[10.5px] text-slate-500 truncate">{t.sub}</div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>

            {/* Today strip */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              {[
                { label: 'Income today', value: tk(d.today.income), sub: '', tone: 'text-emerald-700', bg: 'bg-emerald-50/70' },
                { label: 'Spent today', value: tk(d.today.expense), sub: '', tone: 'text-rose-600', bg: 'bg-rose-50/70' },
                { label: 'Lab invoices today', value: String(d.today.diagnosticInvoices), sub: '', tone: 'text-sky-700', bg: 'bg-sky-50/70' },
                { label: 'Admissions today', value: String(d.today.admissions), sub: '', tone: 'text-violet-700', bg: 'bg-violet-50/70' },
                {
                  label: 'Serials today',
                  value: String(serialStats.total),
                  sub: `${serialStats.waiting} waiting · ${serialStats.inside} inside · ${serialStats.done} done`,
                  tone: 'text-amber-700',
                  bg: 'bg-amber-50/70',
                },
                { label: 'Now admitted', value: String(d.admissions.admitted), sub: `${d.admissions.discharged} discharged`, tone: 'text-slate-900', bg: 'bg-slate-100/70' },
              ].map((t) => (
                <div key={t.label} className={`rounded-2xl ${t.bg} px-4 py-3`}>
                  <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">{t.label}</div>
                  <div className={`text-lg font-black font-mono ${t.tone}`}>{t.value}</div>
                  {t.sub && <div className="text-[10.5px] text-slate-500 truncate">{t.sub}</div>}
                </div>
              ))}
            </div>

            {/* Row: 30-day trend + income sources */}
            <div className="grid grid-cols-1 xl:grid-cols-[1.7fr_1fr] gap-4">
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Title icon={TrendingUp} title="Last 30 days" hint={`${tk(last30.income)} in · ${tk(last30.expense)} out · ${last30.patients} new patients`} />
                  <div className="flex gap-3 text-[11px] text-slate-500 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1 w-4 rounded bg-emerald-500" /> Income
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1 w-4 rounded bg-rose-400" /> Expense
                    </span>
                  </div>
                </div>
                <AreaChart data={d.daily} />
              </Card>
              <Card className="p-5">
                <Title icon={PieChart} title="Where the income comes from" hint="money collected, all time" tone="bg-sky-50 text-sky-600" />
                <Donut
                  data={[
                    { label: 'Lab & tests', value: d.diagnostic.collected, color: '#38bdf8' },
                    { label: 'Admissions (IPD)', value: d.admissions.collected, color: '#10b981' },
                  ]}
                  center={
                    <>
                      <span className="text-[10px] text-slate-400">Income</span>
                      <span className="text-sm font-black font-mono">{short(d.totals.income)}</span>
                    </>
                  }
                  empty="No income recorded yet."
                />
                <div className="grid grid-cols-2 gap-2 mt-4 text-[11px]">
                  <div className="rounded-xl bg-sky-50/70 px-3 py-2">
                    <div className="text-slate-500">Lab billed</div>
                    <div className="font-mono font-bold text-slate-800">{tk(d.diagnostic.billed)}</div>
                    <div className="text-slate-400">
                      {d.diagnostic.invoices} invoices · {d.diagnostic.tests} tests
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 px-3 py-2">
                    <div className="text-slate-500">Admissions billed</div>
                    <div className="font-mono font-bold text-slate-800">{tk(d.admissions.billed)}</div>
                    <div className="text-slate-400">
                      {d.admissions.total} admissions · {d.admissions.operations} operations
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Row: 12 months + expenses by category */}
            <div className="grid grid-cols-1 xl:grid-cols-[1.7fr_1fr] gap-4">
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Title icon={CalendarClock} title="Last 12 months" hint="income vs expense" tone="bg-violet-50 text-violet-600" />
                  <div className="flex gap-3 text-[11px] text-slate-500 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Income
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-300" /> Expense
                    </span>
                  </div>
                </div>
                <MonthBars data={d.monthly} />
              </Card>
              <Card className="p-5">
                <Title icon={Wallet} title="Expenses by category" hint="all time" to="/expenses" tone="bg-rose-50 text-rose-500" />
                <HBars
                  rows={d.expenseByCategory.slice(0, 6).map((e, i) => ({
                    label: e.category,
                    value: e.total,
                    sub: `${e.count} entries`,
                    color: ['#fb7185', '#f59e0b', '#a78bfa', '#38bdf8', '#2dd4bf', '#94a3b8'][i % 6],
                  }))}
                  empty="No expenses yet."
                />
              </Card>
            </div>

            {/* Row: patients */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="p-5">
                <Title icon={UserPlus} title="New patients" hint={`${last30.patients} in the last 30 days`} to="/patients" tone="bg-sky-50 text-sky-600" />
                <MiniBars values={d.daily.map((x) => x.newPatients)} />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>{dayLabel(d.daily[0]?.date || todayStr)}</span>
                  <span>Today</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  {[
                    { k: 'Today', v: d.today.newPatients },
                    { k: 'This month', v: d.thisMonth.newPatients },
                    { k: 'All time', v: d.totals.patients },
                  ].map((x) => (
                    <div key={x.k} className="rounded-xl bg-slate-50 py-2">
                      <div className="text-base font-black font-mono">{x.v.toLocaleString()}</div>
                      <div className="text-[10px] text-slate-500">{x.k}</div>
                    </div>
                  ))}
                </div>
              </Card>
              <Card className="p-5">
                <Title icon={Users} title="Patients by gender" tone="bg-violet-50 text-violet-600" />
                <Donut
                  money={false}
                  data={d.patientsByGender.map((g, i) => ({
                    label: g.gender,
                    value: g.count,
                    color: /^m/i.test(g.gender) ? '#38bdf8' : /^f/i.test(g.gender) ? '#fb7185' : PALETTE[(i + 5) % PALETTE.length],
                  }))}
                  center={
                    <>
                      <span className="text-[10px] text-slate-400">Patients</span>
                      <span className="text-sm font-black font-mono">{d.totals.patients.toLocaleString()}</span>
                    </>
                  }
                  empty="No patients yet."
                />
              </Card>
              <Card className="p-5">
                <Title icon={Activity} title="Patients by age" tone="bg-amber-50 text-amber-600" />
                <HBars
                  money={false}
                  rows={['0–12', '13–18', '19–40', '41–60', '60+', 'Not set']
                    .map((band, i) => ({
                      label: band === 'Not set' ? 'Age not set' : `${band} yrs`,
                      value: d.patientsByAge.find((a) => a.band === band)?.count || 0,
                      color: PALETTE[i],
                    }))
                    .filter((r) => r.value > 0)}
                  empty="No patients yet."
                />
              </Card>
            </div>

            {/* Row: lab + admissions + payments */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="p-5">
                <Title icon={FlaskConical} title="Most ordered tests" hint="by number of orders" to="/tests/invoices" tone="bg-sky-50 text-sky-600" />
                <HBars
                  money={false}
                  rows={d.topTests.map((t, i) => ({ label: t.name, value: t.count, sub: `${tk(t.revenue)} billed`, color: PALETTE[i % PALETTE.length] }))}
                  empty="No tests ordered yet."
                />
              </Card>
              <Card className="p-5">
                <Title icon={BedDouble} title="Admissions & beds" to="/admissions" tone="bg-emerald-50 text-emerald-600" />
                <Donut
                  money={false}
                  data={d.admissionsByStatus.map((s) => ({
                    label: s.status,
                    value: s.count,
                    color: s.status === 'Admitted' ? '#10b981' : s.status === 'Discharged' ? '#94a3b8' : '#f59e0b',
                  }))}
                  center={
                    <>
                      <span className="text-[10px] text-slate-400">Admissions</span>
                      <span className="text-sm font-black font-mono">{d.admissions.total}</span>
                    </>
                  }
                  empty="No admissions yet."
                />
                <div className="mt-4">
                  <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                    <span>Bed occupancy</span>
                    <span className="font-bold">
                      {d.beds.occupied}/{d.beds.total} beds
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
                      style={{ width: `${d.beds.total ? Math.min(100, (d.beds.occupied / d.beds.total) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <Title icon={CreditCard} title="How patients pay" hint="lab + admissions, collected" tone="bg-emerald-50 text-emerald-600" />
                <HBars rows={d.paymentMethods.map((p, i) => ({ label: p.method, value: p.total, color: PALETTE[i % PALETTE.length] }))} empty="No payments yet." />
              </Card>
            </div>

            {/* Row: doctors / equipment / shareholders */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="p-5">
                <Title icon={Stethoscope} title="Doctors by department" to="/doctors" tone="bg-emerald-50 text-emerald-600" />
                <HBars
                  money={false}
                  rows={d.doctorsByDepartment.slice(0, 7).map((x, i) => ({ label: x.department, value: x.count, color: PALETTE[i % PALETTE.length] }))}
                  empty="No doctors yet."
                />
              </Card>
              <Card className="p-5">
                <Title icon={Cpu} title="Equipment health" hint={`${d.equipment.items} machines · ${tk(d.equipment.value)}`} to="/equipment" tone="bg-teal-50 text-teal-600" />
                <Donut
                  money={false}
                  data={[
                    { label: 'Working', value: d.equipment.working, color: '#10b981' },
                    { label: 'In repair', value: d.equipment.repair, color: '#f59e0b' },
                    { label: 'Not working', value: d.equipment.broken, color: '#fb7185' },
                  ]}
                  center={
                    <>
                      <span className="text-[10px] text-slate-400">Machines</span>
                      <span className="text-sm font-black font-mono">{d.equipment.items}</span>
                    </>
                  }
                  empty="No equipment yet."
                />
              </Card>
              <Card className="p-5">
                <Title icon={PieChart} title="Shareholders" hint={`${d.shareholders.count} active`} to="/shareholders" tone="bg-indigo-50 text-indigo-600" />
                <div className="space-y-2 text-[12px]">
                  {[
                    { k: 'Total invested', v: tk(d.shareholders.invested), c: 'text-slate-900' },
                    { k: 'Share value sold', v: tk(d.shareholders.shareValue), c: 'text-slate-900' },
                    { k: 'Share money received', v: tk(d.shareholders.sharePaid), c: 'text-emerald-700' },
                    { k: 'Share money still due', v: tk(d.shareholders.shareDue), c: d.shareholders.shareDue > 0 ? 'text-amber-700' : 'text-slate-500' },
                    { k: 'Profit paid out', v: tk(d.shareholders.payouts), c: 'text-sky-700' },
                  ].map((r) => (
                    <div key={r.k} className="flex justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-0">
                      <span className="text-slate-500">{r.k}</span>
                      <span className={`font-mono font-bold ${r.c}`}>{r.v}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3">
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-sky-400"
                      style={{ width: `${d.shareholders.shareValue ? Math.min(100, (d.shareholders.sharePaid / d.shareholders.shareValue) * 100) : 0}%` }}
                    />
                  </div>
                  <div className="text-[10.5px] text-slate-400 mt-1">share money received</div>
                </div>
              </Card>
            </div>

            {/* Row: recent activity */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <Card className="p-5">
                <Title icon={BedDouble} title="Recent admissions" to="/admissions" />
                {d.recentAdmissions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">No admissions yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {d.recentAdmissions.map((a) => (
                      <div key={a.id} className="flex items-center gap-3 py-2.5">
                        <span className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                          {a.status === 'Admitted' ? <BedDouble className="h-3.5 w-3.5" /> : <Scissors className="h-3.5 w-3.5" />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold truncate">{a.patientName}</div>
                          <div className="text-[10.5px] text-slate-400 truncate">
                            #{a.admissionNo} · {a.room || 'Room —'} · {a.doctorName || 'Dr. On Duty'} · {fmtDate(a.date)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-mono font-bold">{tk(a.grandTotal)}</div>
                          {a.due > 0 ? (
                            <div className="text-[10px] font-mono text-rose-500">due {tk(a.due)}</div>
                          ) : (
                            <div className="text-[10px] text-slate-400">{a.status}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              <Card className="p-5">
                <Title icon={FlaskConical} title="Recent lab invoices" to="/tests/invoices" tone="bg-sky-50 text-sky-600" />
                {d.recentDiagnostic.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">No lab invoices yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {d.recentDiagnostic.map((r) => (
                      <div key={r.id} className="flex items-center gap-3 py-2.5">
                        <span className="h-8 w-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 text-[11px] font-black">{r.tests}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold truncate">{r.patientName}</div>
                          <div className="text-[10.5px] text-slate-400 truncate">
                            {r.invoiceNo} · {r.sampleStatus || 'Pending'} · {fmtDate(r.date)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-mono font-bold">{tk(r.grandTotal)}</div>
                          {r.due > 0 ? (
                            <div className="text-[10px] font-mono text-rose-500">due {tk(r.due)}</div>
                          ) : (
                            <div className="text-[10px] text-emerald-600">{r.paymentStatus}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
