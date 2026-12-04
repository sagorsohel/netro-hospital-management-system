import React, { useState, useMemo } from 'react';
import { DateRangeFilter, dateRangeLabel, dateRangeToParams, type DateRangeValue } from '../../components/common/DateRangeFilter';
import { TablePager } from '../../components/common/TablePager';
import { useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Search,
  Plus,
  Eye,
  Printer,
  LogOut,
  Calendar,
  CheckCircle2,
  Clock,
  User,
  CreditCard,
  Building2,
  X,
  AlertCircle,
  Scissors,
  Receipt,
  Sparkles,
  ArrowRight,
  Stethoscope,
  Filter,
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
  useGetAdmissionsQuery,
  useDischargeAdmissionMutation,
  type InpatientAdmission,
} from '../../store/api/admissionApi';
import { AdmissionSlipModal } from '../../components/admissions/AdmissionSlipModal';

export const AdmissionsPage: React.FC = () => {
  const navigate = useNavigate();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dateRange, setDateRange] = useState<DateRangeValue>({ preset: 'all' });
  const rangeParams = useMemo(() => dateRangeToParams(dateRange), [dateRange]);

  // Queries & Mutations
  const { data: admissionsData, isLoading, isFetching } = useGetAdmissionsQuery({
    search: searchTerm || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    page,
    limit,
    ...rangeParams,
  });

  const [dischargeAdmission, { isLoading: isDischarging }] = useDischargeAdmissionMutation();

  // Modal States
  const [selectedAdmissionForSlip, setSelectedAdmissionForSlip] =
    useState<InpatientAdmission | null>(null);
  const [isSlipOpen, setIsSlipOpen] = useState(false);

  const [admissionToDischarge, setAdmissionToDischarge] =
    useState<InpatientAdmission | null>(null);
  const [dischargeNotes, setDischargeNotes] = useState('');
  const [settleDue, setSettleDue] = useState(true);
  const [dischargePaymentMethod, setDischargePaymentMethod] = useState('Cash');

  // rows opened to show their full bill / guardian / notes
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleRow = (id: string) =>
    setExpanded((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Handle Discharge Submit
  const handleConfirmDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admissionToDischarge) return;

    try {
      await dischargeAdmission({
        id: admissionToDischarge.id,
        data: {
          dischargeNotes,
          settleDue,
          finalPaymentMethod: dischargePaymentMethod,
        },
      }).unwrap();

      setAdmissionToDischarge(null);
      setDischargeNotes('');
    } catch (err: any) {
      console.error('Failed to discharge patient:', err);
      alert(err?.data?.message || 'Failed to discharge patient.');
    }
  };

  const admissionsList = admissionsData?.data || [];
  const meta = admissionsData?.meta || { total: 0, page: 1, limit: 10, totalPages: 1 };

  // Totals for the whole selected period (from the server, not just this page)
  const stats = {
    currentlyAdmitted: admissionsData?.summary?.currentlyAdmitted ?? 0,
    admissions: admissionsData?.summary?.admissions ?? meta.total,
    discharged: admissionsData?.summary?.discharged ?? 0,
    totalBilled: admissionsData?.summary?.billed ?? 0,
    collected: admissionsData?.summary?.collected ?? 0,
    totalDue: admissionsData?.summary?.due ?? 0,
    dueCount: admissionsData?.summary?.dueCount ?? 0,
  };
  const periodLabel = dateRangeLabel(dateRange);

  return (
    <div className="space-y-3.5 max-w-[1600px] mx-auto select-none pb-6">
      {/* 1. Page Header & Quick Navigation Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 sm:px-4 rounded-xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Admission Invoices
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Ward Management
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Every inpatient admission bill — who is admitted, room & bed, payments, dues and discharge.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => navigate('/tests/pos')}
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-primary text-xs font-semibold transition cursor-pointer"
          >
            <Receipt className="h-3.5 w-3.5 text-slate-400" />
            <span>Diagnostic POS</span>
          </button>
          <button
            onClick={() => navigate('/admissions/new')}
            type="button"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-2xs transition-all cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New admission (POS)</span>
          </button>
        </div>
      </div>

      {/* Date filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 bg-white p-2 sm:px-3 rounded-xl border border-slate-200/90 shadow-2xs">
        <DateRangeFilter
          value={dateRange}
          onChange={(v) => {
            setDateRange(v);
            setPage(1);
          }}
        />
        <span className="text-[11px] text-slate-500">
          Figures for: <strong className="text-slate-700">{periodLabel}</strong> (by admission date){isFetching && <span className="text-slate-400"> · updating…</span>}
        </span>
      </div>

      {/* 2. Compact Modern KPI Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Card 1: Currently Admitted */}
        <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
              Active Inpatients
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold font-mono text-slate-900">
                {stats.currentlyAdmitted}
              </span>
              <span className="text-[11px] text-emerald-700 font-medium">Occupying beds now</span>
            </div>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <BedDouble className="h-4.5 w-4.5" />
          </div>
        </div>

        {/* Card 2: Discharged */}
        <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
              Admissions
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold font-mono text-slate-900">
                {stats.admissions}
              </span>
              <span className="text-[11px] text-slate-400">{stats.discharged} discharged</span>
            </div>
          </div>
          <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <LogOut className="h-4.5 w-4.5" />
          </div>
        </div>

        {/* Card 3: Total IPD Billing */}
        <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
              Total Billing
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold font-mono text-slate-900">
                ৳{stats.totalBilled.toLocaleString()}
              </span>
              <span className="text-[11px] text-emerald-700 font-medium">৳{stats.collected.toLocaleString()} collected</span>
            </div>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <Receipt className="h-4.5 w-4.5" />
          </div>
        </div>

        {/* Card 4: Outstanding Due */}
        <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
              Outstanding Dues
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className={`text-xl font-bold font-mono ${stats.totalDue > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                ৳{stats.totalDue.toLocaleString()}
              </span>
              <span className="text-[11px] text-slate-400">
                {stats.dueCount > 0 ? `${stats.dueCount} patient${stats.dueCount === 1 ? '' : 's'}` : 'Pending Collection'}
              </span>
            </div>
          </div>
          <div className="h-9 w-9 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <AlertCircle className="h-4.5 w-4.5" />
          </div>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="p-2 sm:p-2.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-2.5">
        {/* Search Input */}
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search admission no, patient name, phone, room..."
            className="w-full h-8 pl-8.5 pr-8 rounded-lg border border-slate-300 focus:border-primary text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden transition shadow-2xs"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Status Filter & Count Badge */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span>Status:</span>
          </div>
          <div className="w-44">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-white border-slate-300">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  All Admissions
                </SelectItem>
                <SelectItem value="Admitted" className="text-xs">
                  Currently Admitted
                </SelectItem>
                <SelectItem value="Discharged" className="text-xs">
                  Discharged
                </SelectItem>
                <SelectItem value="Under Observation" className="text-xs">
                  Under Observation
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono shrink-0">
            {meta.total} in period
          </span>
        </div>
      </div>

      {/* 4. Admission invoices — clean table, click a row to open its details */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Admission invoices</h2>
            <p className="text-[11px] text-slate-500">Click a row to see the full bill, guardian and notes</p>
          </div>
          {admissionsList.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((cur) => (cur.size === admissionsList.length ? new Set() : new Set(admissionsList.map((a) => a.id))))}
              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
            >
              {expanded.size === admissionsList.length ? 'Collapse all' : 'Expand all'}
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
                <th className="py-2.5 px-3 font-semibold">Room / bed</th>
                <th className="py-2.5 px-3 font-semibold">Doctor</th>
                <th className="py-2.5 px-3 font-semibold text-right">Bill</th>
                <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                <th className="py-2.5 pl-3 pr-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-1.5" />
                    <span className="text-xs">Loading admission invoices…</span>
                  </td>
                </tr>
              ) : admissionsList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <BedDouble className="h-8 w-8 text-slate-300 mx-auto mb-1.5" />
                    <p className="font-semibold text-slate-800 text-xs">No admission invoices found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Use Admission POS to admit a patient.</p>
                  </td>
                </tr>
              ) : (
                admissionsList.map((adm, idx) => {
                  const n = (v: unknown) => parseFloat(String(v ?? 0)) || 0;
                  const grandTotal = n(adm.grandTotal);
                  const due = n(adm.dueAmount);
                  const paid = Math.max(0, grandTotal - due);
                  const open = expanded.has(adm.id);
                  const admitted = adm.status === 'Admitted';
                  const fmtDate = (d?: string | null) =>
                    d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
                  const days = Math.max(
                    1,
                    Math.ceil(((adm.dischargeDate ? new Date(adm.dischargeDate) : new Date()).getTime() - new Date(adm.admissionDate).getTime()) / 86400000)
                  );

                  return (
                    <React.Fragment key={adm.id}>
                      <tr
                        onClick={() => toggleRow(adm.id)}
                        className={`border-t border-slate-100 cursor-pointer transition-colors ${open ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'}`}
                      >
                        <td className="py-3 pl-4 pr-1 align-middle">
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
                              <span className="font-mono font-semibold text-primary">#{adm.admissionNo}</span>
                              <span className="block text-[10.5px] text-slate-400 mt-0.5">{fmtDate(adm.admissionDate)}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-900 block">{adm.patientName}</span>
                          <span className="text-[10.5px] text-slate-500 font-mono">
                            {adm.patientUniqueId || 'PAT-ID'} · {adm.patientPhone}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-800 block">Room {adm.roomNumber || 'N/A'}</span>
                          <span className="text-[10.5px] text-slate-500">
                            {adm.bedNumber || 'Bed 1'} · {adm.roomName || 'General Ward'}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-medium text-slate-800 block">{adm.doctorName || 'Dr. On Duty'}</span>
                          <span className="text-[10.5px] text-slate-500">{adm.department || 'Inpatient (IPD)'}</span>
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
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold ${
                              admitted ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${admitted ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                            {adm.status}
                          </span>
                        </td>

                        <td className="py-3 pl-3 pr-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => {
                                setSelectedAdmissionForSlip(adm);
                                setIsSlipOpen(true);
                              }}
                              title="Print admission slip"
                              type="button"
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary hover:bg-slate-100 transition cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => navigate(`/patients/${adm.patientId}`)}
                              title="Patient profile"
                              type="button"
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary hover:bg-slate-100 transition cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {admitted && (
                              <button
                                onClick={() => {
                                  setAdmissionToDischarge(adm);
                                  setDischargeNotes('');
                                }}
                                title="Discharge patient & settle dues"
                                type="button"
                                className="h-7 px-2.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 transition font-semibold text-[10.5px] flex items-center gap-1 cursor-pointer"
                              >
                                <LogOut className="h-3 w-3" />
                                Discharge
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {open && (
                        <tr className="bg-emerald-50/40">
                          <td colSpan={8} className="px-4 pb-4 pt-0">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 rounded-2xl bg-white border border-emerald-100 p-4">
                              {/* Stay */}
                              <div className="space-y-2">
                                <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5" /> Stay
                                </h4>
                                {[
                                  ['Admitted', fmtDate(adm.admissionDate)],
                                  ['Discharged', adm.dischargeDate ? fmtDate(adm.dischargeDate) : 'Still admitted'],
                                  ['Days', `${days} day${days === 1 ? '' : 's'}`],
                                  ['Room', `${adm.roomNumber || 'N/A'} · ${adm.bedNumber || 'Bed 1'}`],
                                  ['Per day', `৳${n(adm.perDayCharge).toLocaleString()}`],
                                ].map(([k, v]) => (
                                  <div key={k} className="flex justify-between gap-3">
                                    <span className="text-slate-500">{k}</span>
                                    <span className="font-semibold text-slate-800 text-right">{v}</span>
                                  </div>
                                ))}
                                {adm.operationName && (
                                  <div className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-amber-800 font-semibold bg-amber-50 px-2 py-1 rounded-lg">
                                    <Scissors className="h-3 w-3" /> {adm.operationName}
                                  </div>
                                )}
                              </div>

                              {/* Patient & guardian */}
                              <div className="space-y-2 lg:border-x lg:border-slate-100 lg:px-4">
                                <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                  <User className="h-3.5 w-3.5" /> Patient & guardian
                                </h4>
                                {[
                                  ['Age / gender', [adm.patientAge ? `${adm.patientAge} yrs` : null, adm.patientGender].filter(Boolean).join(' · ') || '—'],
                                  ['Guardian', adm.guardianName ? `${adm.guardianName}${adm.guardianRelation ? ` (${adm.guardianRelation})` : ''}` : '—'],
                                  ['Guardian phone', adm.guardianPhone || '—'],
                                  ['Doctor', adm.doctorName || 'Dr. On Duty'],
                                ].map(([k, v]) => (
                                  <div key={k} className="flex justify-between gap-3">
                                    <span className="text-slate-500">{k}</span>
                                    <span className="font-semibold text-slate-800 text-right">{v}</span>
                                  </div>
                                ))}
                                {(adm.diagnosis || adm.notes) && (
                                  <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600 space-y-1">
                                    {adm.diagnosis && (
                                      <p>
                                        <strong className="text-slate-700">Diagnosis:</strong> {adm.diagnosis}
                                      </p>
                                    )}
                                    {adm.notes && (
                                      <p>
                                        <strong className="text-slate-700">Notes:</strong> {adm.notes}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Bill */}
                              <div className="space-y-1.5">
                                <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                                  <CreditCard className="h-3.5 w-3.5" /> Bill · {adm.paymentMethod || 'Cash'}
                                </h4>
                                {[
                                  ['Admission fee', n(adm.admissionFee)],
                                  ['Room charge', n(adm.roomCharge)],
                                  ['Operation', n(adm.operationCharge)],
                                  ...(adm.extraCharges || []).map((c) => [c.key, n(c.value)] as [string, number]),
                                ]
                                  .filter(([, v]) => Number(v) > 0)
                                  .map(([k, v]) => (
                                    <div key={String(k)} className="flex justify-between gap-3">
                                      <span className="text-slate-500">{k}</span>
                                      <span className="font-mono text-slate-800">৳{Number(v).toLocaleString()}</span>
                                    </div>
                                  ))}
                                {n(adm.discountAmount) > 0 && (
                                  <div className="flex justify-between gap-3 text-emerald-700">
                                    <span>Discount</span>
                                    <span className="font-mono">−৳{n(adm.discountAmount).toLocaleString()}</span>
                                  </div>
                                )}
                                <div className="flex justify-between gap-3 pt-1.5 mt-1 border-t border-dashed border-slate-200 font-bold text-slate-900">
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
          noun="admissions"
          onPageChange={setPage}
          onLimitChange={(n) => {
            setLimit(n);
            setPage(1);
          }}
        />
      </div>

      {/* Discharge Confirmation Modal */}
      {admissionToDischarge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-hidden">
          <div className="w-full max-w-md bg-white rounded-xl p-4 sm:p-5 shadow-2xl border border-slate-200 space-y-3.5 max-h-[92vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center font-bold">
                  <LogOut className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Discharge Inpatient
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    #{admissionToDischarge.admissionNo}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAdmissionToDischarge(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Discharging <strong>{admissionToDischarge.patientName}</strong> from{' '}
              <strong>
                Room {admissionToDischarge.roomNumber} ({admissionToDischarge.bedNumber})
              </strong>
              . This will free the assigned bed in room inventory.
            </p>

            <form onSubmit={handleConfirmDischarge} className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Discharge Notes / Medical Summary
                </label>
                <textarea
                  rows={2}
                  value={dischargeNotes}
                  onChange={(e) => setDischargeNotes(e.target.value)}
                  placeholder="e.g. Patient stabilized, vitals normal, discharged with medication instructions."
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs focus:outline-hidden focus:border-primary"
                />
              </div>

              {parseFloat(String(admissionToDischarge.dueAmount || 0)) > 0 && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs space-y-2">
                  <div className="flex justify-between font-bold text-rose-950">
                    <span>Remaining Due Balance:</span>
                    <span className="font-mono">
                      ৳{parseFloat(String(admissionToDischarge.dueAmount)).toLocaleString()}
                    </span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-800">
                    <input
                      type="checkbox"
                      checked={settleDue}
                      onChange={(e) => setSettleDue(e.target.checked)}
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Collect and settle remaining balance now</span>
                  </label>

                  {settleDue && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Settlement Payment Method:
                      </label>
                      <Select
                        value={dischargePaymentMethod}
                        onValueChange={setDischargePaymentMethod}
                      >
                        <SelectTrigger className="h-8 text-xs bg-white border-slate-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash" className="text-xs">Cash at Counter</SelectItem>
                          <SelectItem value="bKash / MFS" className="text-xs">bKash / MFS</SelectItem>
                          <SelectItem value="Nagad" className="text-xs">Nagad MFS</SelectItem>
                          <SelectItem value="Card" className="text-xs">Card POS</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAdmissionToDischarge(null)}
                  className="w-1/2 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDischarging}
                  className="w-1/2 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-hover transition shadow-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  {isDischarging ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Confirm Discharge</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Digital Admission Slip Modal */}
      <AdmissionSlipModal
        isOpen={isSlipOpen}
        onClose={() => setIsSlipOpen(false)}
        admission={selectedAdmissionForSlip}
      />
    </div>
  );
};

export default AdmissionsPage;
