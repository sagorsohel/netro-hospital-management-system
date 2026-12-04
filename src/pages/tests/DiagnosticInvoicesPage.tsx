import React, { useMemo, useState } from 'react';
import { DateRangeFilter, dateRangeLabel, dateRangeToParams, type DateRangeValue } from '../../components/common/DateRangeFilter';
import { TablePager } from '../../components/common/TablePager';
import { useNavigate } from 'react-router-dom';
import {
  FlaskConical,
  Search,
  Plus,
  Eye,
  Printer,
  CreditCard,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  Receipt,
  Wallet,
  ChevronRight,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  useGetDiagnosticInvoicesQuery,
  useSettleDiagnosticDueMutation,
  type DiagnosticInvoice,
} from '../../store/api/diagnosticInvoiceApi';
import { DiagnosticSlipModal } from '../../components/tests/DiagnosticSlipModal';

export const DiagnosticInvoicesPage: React.FC = () => {
  const navigate = useNavigate();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dateRange, setDateRange] = useState<DateRangeValue>({ preset: 'all' });
  const rangeParams = useMemo(() => dateRangeToParams(dateRange), [dateRange]);

  // Queries & Mutations
  const { data: invoicesData, isLoading, isFetching } = useGetDiagnosticInvoicesQuery({
    search: searchTerm || undefined,
    paymentStatus: paymentFilter !== 'all' ? paymentFilter : undefined,
    page,
    limit,
    ...rangeParams,
  });

  const [settleDueMutation, { isLoading: isSettling }] = useSettleDiagnosticDueMutation();

  // Slip Modal State
  const [selectedInvoiceForSlip, setSelectedInvoiceForSlip] =
    useState<DiagnosticInvoice | null>(null);
  const [isSlipOpen, setIsSlipOpen] = useState(false);

  // Settle Due Modal State
  const [invoiceToSettle, setInvoiceToSettle] = useState<DiagnosticInvoice | null>(null);
  const [settleAmount, setSettleAmount] = useState<number | string>('');
  const [settleMethod, setSettleMethod] = useState('Cash');

  // rows opened to show their tests and bill
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleRow = (id: string) =>
    setExpanded((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleOpenSettle = (inv: DiagnosticInvoice) => {
    setInvoiceToSettle(inv);
    setSettleAmount(parseFloat(String(inv.dueAmount || 0)));
    setSettleMethod('Cash');
  };

  const handleConfirmSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceToSettle) return;

    try {
      await settleDueMutation({
        id: invoiceToSettle.id,
        data: {
          additionalPayment: parseFloat(String(settleAmount)) || 0,
          paymentMethod: settleMethod,
        },
      }).unwrap();

      setInvoiceToSettle(null);
    } catch (err: any) {
      console.error('Failed to settle due:', err);
      alert(err?.data?.message || 'Failed to settle due payment.');
    }
  };

  const invoicesList = invoicesData?.data || [];
  const meta = invoicesData?.meta || { total: 0, page: 1, limit: 10, totalPages: 1 };
  const summary = invoicesData?.summary || { invoices: 0, tests: 0, billed: 0, collected: 0, due: 0, discount: 0, dueCount: 0 };
  const collectedPct = summary.billed > 0 ? Math.round((summary.collected / summary.billed) * 100) : 0;
  const periodLabel = dateRangeLabel(dateRange);

  return (
    <div className="space-y-3.5 max-w-[1600px] mx-auto pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 sm:px-4 rounded-2xl border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Diagnostic Invoices</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
              <FlaskConical className="h-3 w-3" />
              Lab ledger
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Every lab & test bill — tests ordered, report delivery, payments and dues.</p>
        </div>
        <button
          onClick={() => navigate('/tests/pos')}
          type="button"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-2xs transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New test order (POS)</span>
        </button>
      </div>

      {/* Date filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 bg-white p-2 sm:px-3 rounded-2xl border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)]">
        <DateRangeFilter
          value={dateRange}
          onChange={(v) => {
            setDateRange(v);
            setPage(1);
          }}
        />
        <span className="text-[11px] text-slate-500">
          Figures for: <strong className="text-slate-700">{periodLabel}</strong>
          {isFetching && <span className="text-slate-400"> · updating…</span>}
        </span>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Invoices', value: summary.invoices.toLocaleString(), sub: `${summary.tests} tests ordered`, icon: FlaskConical, chip: 'bg-sky-100 text-sky-700', bg: 'from-sky-50', tone: 'text-slate-900' },
          {
            label: 'Total billed',
            value: `৳${summary.billed.toLocaleString()}`,
            sub: summary.discount > 0 ? `৳${summary.discount.toLocaleString()} discount given` : 'after discounts',
            icon: Receipt,
            chip: 'bg-violet-100 text-violet-700',
            bg: 'from-violet-50',
            tone: 'text-slate-900',
          },
          { label: 'Collected', value: `৳${summary.collected.toLocaleString()}`, sub: `${collectedPct}% of billed`, icon: Wallet, chip: 'bg-emerald-100 text-emerald-700', bg: 'from-emerald-50', tone: 'text-emerald-700', bar: collectedPct },
          {
            label: 'Due',
            value: `৳${summary.due.toLocaleString()}`,
            sub: summary.dueCount > 0 ? `${summary.dueCount} invoice${summary.dueCount === 1 ? '' : 's'} with due` : 'nothing pending',
            icon: AlertCircle,
            chip: 'bg-rose-100 text-rose-600',
            bg: summary.due > 0 ? 'from-rose-50' : 'from-slate-50',
            tone: summary.due > 0 ? 'text-rose-600' : 'text-slate-400',
            onClick: summary.dueCount > 0 ? () => { setPaymentFilter('hasDue'); setPage(1); } : undefined,
          },
        ].map((k) => (
          <div
            key={k.label}
            onClick={k.onClick}
            className={`rounded-2xl border border-slate-200/70 bg-gradient-to-br ${k.bg} to-white p-4 shadow-[0_2px_14px_rgba(15,23,42,0.03)] ${k.onClick ? 'cursor-pointer hover:border-rose-200' : ''}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">{k.label}</span>
              <span className={`h-8 w-8 rounded-xl flex items-center justify-center ${k.chip}`}>
                <k.icon className="h-4 w-4" />
              </span>
            </div>
            <div className={`text-xl font-black font-mono mt-1 ${k.tone}`}>{k.value}</div>
            {k.bar !== undefined ? (
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex-1 bg-white h-1.5 rounded-full overflow-hidden border border-emerald-100">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${k.bar}%` }} />
                </div>
                <span className="text-[10px] font-bold text-emerald-700">{k.sub}</span>
              </div>
            ) : (
              <span className={`text-[11px] ${k.onClick ? 'text-rose-700 font-semibold' : 'text-slate-400'}`}>
                {k.sub}
                {k.onClick ? ' →' : ''}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Search + payment filter */}
      <div className="p-2 sm:p-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search invoice no, patient, phone, doctor…"
            className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-slate-200 focus:border-primary text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden transition"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { v: 'all', l: 'All' },
            { v: 'Paid', l: 'Paid' },
            { v: 'Partial', l: 'Partial' },
            { v: 'Due', l: 'Unpaid' },
            { v: 'hasDue', l: 'Any due' },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              onClick={() => {
                setPaymentFilter(o.v);
                setPage(1);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                paymentFilter === o.v ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {o.l}
            </button>
          ))}
          <span className="ml-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono">{meta.total} found</span>
        </div>
      </div>

      {/* Invoices table — click a row to open its tests and bill */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Test invoices</h2>
            <p className="text-[11px] text-slate-500">Click a row to see every test, delivery and the bill</p>
          </div>
          {invoicesList.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((cur) => (cur.size === invoicesList.length ? new Set() : new Set(invoicesList.map((i) => i.id))))}
              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
            >
              {expanded.size === invoicesList.length ? 'Collapse all' : 'Expand all'}
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="text-[10.5px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 pl-4 pr-1 w-8" />
                <th className="py-2.5 px-3 font-semibold">Invoice</th>
                <th className="py-2.5 px-3 font-semibold">Patient</th>
                <th className="py-2.5 px-3 font-semibold">Tests</th>
                <th className="py-2.5 px-3 font-semibold">Ref. doctor</th>
                <th className="py-2.5 px-3 font-semibold">Delivery</th>
                <th className="py-2.5 px-3 font-semibold text-right">Bill</th>
                <th className="py-2.5 px-3 font-semibold text-center">Payment</th>
                <th className="py-2.5 pl-3 pr-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-slate-400">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-1.5" />
                    <span className="text-xs">Loading diagnostic invoices…</span>
                  </td>
                </tr>
              ) : invoicesList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-slate-400">
                    <FlaskConical className="h-8 w-8 text-slate-300 mx-auto mb-1.5" />
                    <p className="font-semibold text-slate-800 text-xs">No diagnostic invoices found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Use "New test order (POS)" to make a bill.</p>
                  </td>
                </tr>
              ) : (
                invoicesList.map((inv, idx) => {
                  const n = (v: unknown) => parseFloat(String(v ?? 0)) || 0;
                  const grandTotal = n(inv.grandTotal);
                  const due = n(inv.dueAmount);
                  const paid = n(inv.paidAmount) || Math.max(0, grandTotal - due);
                  const items = Array.isArray(inv.items) ? inv.items : [];
                  const open = expanded.has(inv.id);
                  const payTone =
                    inv.paymentStatus === 'Paid'
                      ? 'bg-emerald-50 text-emerald-700'
                      : inv.paymentStatus === 'Partial'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700';
                  return (
                    <React.Fragment key={inv.id}>
                      <tr
                        onClick={() => toggleRow(inv.id)}
                        className={`border-t border-slate-100 cursor-pointer transition-colors ${open ? 'bg-sky-50/40' : 'hover:bg-slate-50/70'}`}
                      >
                        <td className="py-3 pl-4 pr-1">
                          <span
                            className={`h-6 w-6 rounded-lg flex items-center justify-center transition-all ${
                              open ? 'bg-primary text-white rotate-90' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400 font-mono w-4">{(meta.page - 1) * limit + idx + 1}</span>
                            <div>
                              <span className="font-mono font-semibold text-primary">{inv.invoiceNo}</span>
                              <span className="block text-[10.5px] text-slate-400 mt-0.5">
                                {new Date(inv.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-900 block">{inv.patientName}</span>
                          <span className="text-[10.5px] text-slate-500 font-mono">
                            {inv.patientUniqueId || 'PAT-ID'} · {inv.patientPhone}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="h-6 min-w-6 px-1.5 rounded-md bg-sky-50 text-sky-700 font-bold text-[10.5px] flex items-center justify-center">{items.length}</span>
                            <span className="text-slate-700 truncate max-w-[220px] block">{items.map((t) => t.testName).join(', ') || '—'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">{inv.doctorName || 'Self / Medical Officer'}</td>
                        <td className="py-3 px-3">
                          <span className="text-slate-700 block">{inv.deliveryDate || '—'}</span>
                          <span className="text-[10.5px] text-slate-400">{inv.sampleStatus || 'Pending'}</span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span className="font-bold font-mono text-slate-900 block">৳{grandTotal.toLocaleString()}</span>
                          {due > 0 ? (
                            <span className="text-[10.5px] font-semibold text-rose-600">Due ৳{due.toLocaleString()}</span>
                          ) : (
                            <span className="text-[10.5px] font-semibold text-emerald-700">Paid in full</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-[10.5px] font-semibold ${payTone}`}>{inv.paymentStatus}</span>
                        </td>
                        <td className="py-3 pl-3 pr-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setSelectedInvoiceForSlip(inv);
                                setIsSlipOpen(true);
                              }}
                              title="Print / view lab voucher"
                              type="button"
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary hover:bg-slate-100 transition cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => navigate(`/patients/${inv.patientId}`)}
                              title="Patient profile"
                              type="button"
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary hover:bg-slate-100 transition cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {due > 0 && (
                              <button
                                onClick={() => handleOpenSettle(inv)}
                                title="Settle due"
                                type="button"
                                className="h-7 px-2.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 transition font-semibold text-[10.5px] flex items-center gap-1 cursor-pointer"
                              >
                                <CreditCard className="h-3 w-3" />
                                Settle
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {open && (
                        <tr className="bg-sky-50/40">
                          <td colSpan={9} className="px-4 pb-4 pt-0">
                            <div className="grid grid-cols-1 xl:grid-cols-[2fr_1fr] gap-3 rounded-2xl bg-white border border-sky-100 p-4">
                              {/* Tests */}
                              <div>
                                <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
                                  <FlaskConical className="h-3.5 w-3.5" /> Tests ordered ({items.length})
                                </h4>
                                <div className="rounded-xl border border-slate-100 overflow-hidden">
                                  <table className="w-full text-[11.5px]">
                                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                                      <tr>
                                        <th className="text-left py-1.5 px-2.5 font-semibold">Test</th>
                                        <th className="text-left py-1.5 px-2.5 font-semibold">Sample / room</th>
                                        <th className="text-left py-1.5 px-2.5 font-semibold">Delivery</th>
                                        <th className="text-right py-1.5 px-2.5 font-semibold">Price</th>
                                        <th className="text-right py-1.5 px-2.5 font-semibold">Final</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {items.map((t, i) => (
                                        <tr key={`${t.testName}-${i}`} className="border-t border-slate-100">
                                          <td className="py-1.5 px-2.5">
                                            <span className="font-semibold text-slate-800">{t.testName}</span>
                                            {t.quantity && t.quantity > 1 ? <span className="text-slate-400"> ×{t.quantity}</span> : null}
                                            {t.category ? <span className="block text-[10px] text-slate-400">{t.category}</span> : null}
                                          </td>
                                          <td className="py-1.5 px-2.5 text-slate-600">{[t.sampleType, t.roomNumber && `Room ${t.roomNumber}`].filter(Boolean).join(' · ') || '—'}</td>
                                          <td className="py-1.5 px-2.5 text-slate-600">{t.deliveryDate || inv.deliveryDate || '—'}</td>
                                          <td className="py-1.5 px-2.5 text-right font-mono text-slate-500">৳{n(t.price).toLocaleString()}</td>
                                          <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-slate-800">
                                            ৳{n(t.finalAmount).toLocaleString()}
                                            {n(t.discountAmount) > 0 && <span className="block text-[10px] text-emerald-600 font-normal">−৳{n(t.discountAmount).toLocaleString()}</span>}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                                <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2.5 text-[11px] text-slate-500">
                                  <span>
                                    Patient: <strong className="text-slate-700">{[inv.patientAge ? `${inv.patientAge} yrs` : null, inv.patientGender].filter(Boolean).join(' · ') || '—'}</strong>
                                  </span>
                                  <span>
                                    Doctor: <strong className="text-slate-700">{inv.doctorName || 'Self / Medical Officer'}</strong>
                                  </span>
                                  <span>
                                    Sample: <strong className="text-slate-700">{inv.sampleStatus || 'Pending'}</strong>
                                  </span>
                                </div>
                                {inv.notes && <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600"><strong className="text-slate-700">Notes:</strong> {inv.notes}</p>}
                              </div>

                              {/* Bill */}
                              <div className="space-y-1.5 xl:border-l xl:border-slate-100 xl:pl-4">
                                <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                                  <CreditCard className="h-3.5 w-3.5" /> Bill · {inv.paymentMethod || 'Cash'}
                                </h4>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Subtotal</span>
                                  <span className="font-mono text-slate-800">৳{n(inv.subtotal).toLocaleString()}</span>
                                </div>
                                {n(inv.discountAmount) > 0 && (
                                  <div className="flex justify-between text-emerald-700">
                                    <span>Discount</span>
                                    <span className="font-mono">−৳{n(inv.discountAmount).toLocaleString()}</span>
                                  </div>
                                )}
                                <div className="flex justify-between pt-1.5 border-t border-dashed border-slate-200 font-bold text-slate-900">
                                  <span>Total</span>
                                  <span className="font-mono">৳{grandTotal.toLocaleString()}</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 pt-1">
                                  <div className="rounded-xl bg-emerald-50 px-2.5 py-1.5">
                                    <span className="block text-[10px] text-emerald-700 font-semibold">Paid</span>
                                    <span className="font-mono font-bold text-emerald-800">৳{paid.toLocaleString()}</span>
                                  </div>
                                  <div className={`rounded-xl px-2.5 py-1.5 ${due > 0 ? 'bg-rose-50' : 'bg-slate-50'}`}>
                                    <span className={`block text-[10px] font-semibold ${due > 0 ? 'text-rose-600' : 'text-slate-500'}`}>Due</span>
                                    <span className={`font-mono font-bold ${due > 0 ? 'text-rose-700' : 'text-slate-600'}`}>৳{due.toLocaleString()}</span>
                                  </div>
                                </div>
                                {due > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenSettle(inv)}
                                    className="w-full mt-1 h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                                  >
                                    <CreditCard className="h-3.5 w-3.5" /> Settle ৳{due.toLocaleString()} now
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePager
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          limit={limit}
          noun="invoices"
          onPageChange={setPage}
          onLimitChange={(n) => {
            setLimit(n);
            setPage(1);
          }}
        />
      </div>

      {/* Settle Due Modal */}
      {invoiceToSettle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-hidden">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-dark">
                    Settle Diagnostic Due
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {invoiceToSettle.invoiceNo}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInvoiceToSettle(null)}
                className="text-slate-400 hover:text-dark p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient:</span>
                <span className="font-bold text-slate-900">{invoiceToSettle.patientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Grand Total:</span>
                <span className="font-semibold text-slate-800">
                  ৳{parseFloat(String(invoiceToSettle.grandTotal)).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Already Paid:</span>
                <span className="font-semibold text-emerald-700">
                  ৳{parseFloat(String(invoiceToSettle.paidAmount)).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between font-bold text-rose-600 pt-1 border-t border-slate-200">
                <span>Current Remaining Due:</span>
                <span>৳{parseFloat(String(invoiceToSettle.dueAmount)).toLocaleString()}</span>
              </div>
            </div>

            <form onSubmit={handleConfirmSettle} className="space-y-3.5 pt-1 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Payment Amount to Collect (BDT) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={parseFloat(String(invoiceToSettle.dueAmount))}
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-bold text-dark focus:outline-hidden focus:border-primary"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Payment Method
                </label>
                <Select value={settleMethod} onValueChange={setSettleMethod}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="bKash / MFS">bKash / MFS</SelectItem>
                    <SelectItem value="Nagad">Nagad</SelectItem>
                    <SelectItem value="Card">Debit / Credit Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInvoiceToSettle(null)}
                  className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSettling}
                  className="w-1/2 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSettling ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Record Payment</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Diagnostic Slip Modal */}
      <DiagnosticSlipModal
        isOpen={isSlipOpen}
        onClose={() => setIsSlipOpen(false)}
        invoice={selectedInvoiceForSlip}
      />
    </div>
  );
};

export default DiagnosticInvoicesPage;
