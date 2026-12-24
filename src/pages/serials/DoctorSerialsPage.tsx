import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  DoorOpen,
  Phone,
  Search,
  UserCheck,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Printer,
  Eye,
  Trash2,
  Stethoscope,
  ChevronRight,
  TrendingUp,
  RotateCcw,
  Sparkles,
  Ticket,
  Users,
  Check,
  X,
  CreditCard,
  Building2,
  Activity,
  Play,
  CheckCheck,
  ChevronDown,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { useGetDoctorsQuery, type Doctor } from '../../store/api/doctorApi';
import { usePatientSearch } from '../../hooks/usePatientSearch';
import {
  useGetDoctorSerialsQuery,
  useCreateDoctorSerialMutation,
  useUpdateDoctorSerialStatusMutation,
  useDeleteDoctorSerialMutation,
  useLazyGetSerialByTokenQuery,
  type DoctorSerial,
} from '../../store/api/serialApi';
import { DoctorSerialSlipModal, printDoctorSerialSlip } from '../../components/serials/DoctorSerialSlipModal';

export const DoctorSerialsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefillDoctorId = searchParams.get('doctorId');
  const prefillPatientId = searchParams.get('patientId');

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Form State
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(prefillDoctorId || '');
  const [doctorSearchTerm, setDoctorSearchTerm] = useState<string>('');
  const [isDoctorDropdownOpen, setIsDoctorDropdownOpen] = useState<boolean>(false);
  const doctorSearchRef = useRef<HTMLDivElement>(null);

  const [appointmentDate, setAppointmentDate] = useState<string>(todayStr);
  const [intakeMode, setIntakeMode] = useState<'existing' | 'new'>('existing');

  // Patient Info State
  const [selectedPatientId, setSelectedPatientId] = useState<string>(prefillPatientId || '');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientGender, setPatientGender] = useState('Male');
  const [patientAddress, setPatientAddress] = useState('');
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const { data: patientsData, isLoading: patientsLoading } = usePatientSearch(patientSearchTerm, prefillPatientId);
  const [isPatientDropdownOpen, setIsPatientDropdownOpen] = useState(false);
  const patientSearchRef = useRef<HTMLDivElement>(null);

  // Visit & Financial State
  const [visitType, setVisitType] = useState<'First Visit' | 'Follow-up' | 'Report Show' | 'Emergency'>('First Visit');
  const [consultationFee, setConsultationFee] = useState<number>(1000);
  const [discount, setDiscount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number | string>(1000);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Card'>('Cash');
  const [symptoms, setSymptoms] = useState('');

  // Live Query & Monitor State
  const [querySearch, setQuerySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Waiting' | 'In Consultation' | 'Completed' | 'Cancelled'>('all');
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<string>('all');

  // Slip Modal State
  const [selectedSlipSerial, setSelectedSlipSerial] = useState<DoctorSerial | null>(null);
  const [isSlipOpen, setIsSlipOpen] = useState(false);
  const [recentSuccessSerial, setRecentSuccessSerial] = useState<DoctorSerial | null>(null);

  // API Queries & Mutations
  const { data: doctorsData, isLoading: doctorsLoading } = useGetDoctorsQuery({ limit: 100 });
  const { data: serialsData, isLoading: serialsLoading } = useGetDoctorSerialsQuery({
    date: appointmentDate,
  });

  const [createSerial, { isLoading: isSubmitting }] = useCreateDoctorSerialMutation();
  const [updateStatus] = useUpdateDoctorSerialStatusMutation();
  const [deleteSerial] = useDeleteDoctorSerialMutation();
  const [lookupToken] = useLazyGetSerialByTokenQuery();

  const doctorsList: Doctor[] = doctorsData?.data || [];
  const patientsList = patientsData?.data || [];
  const serialsList: DoctorSerial[] = serialsData?.data || [];

  // Default to first active doctor if none selected
  useEffect(() => {
    if (!selectedDoctorId && doctorsList.length > 0) {
      setSelectedDoctorId(doctorsList[0].id);
    }
  }, [doctorsList, selectedDoctorId]);

  // Selected Doctor Object
  const selectedDoctor = useMemo(() => {
    return doctorsList.find((d) => d.id === selectedDoctorId) || doctorsList[0];
  }, [doctorsList, selectedDoctorId]);

  // Track if doctor input has been initially set so deleting/clearing doesn't force re-fill
  const isDoctorInputInitializedRef = useRef<boolean>(false);

  // Sync doctorSearchTerm only once when selected doctor first loads
  useEffect(() => {
    if (selectedDoctor && !isDoctorInputInitializedRef.current) {
      setDoctorSearchTerm(selectedDoctor.name);
      isDoctorInputInitializedRef.current = true;
    }
  }, [selectedDoctor]);

  // Filtered doctors based on user typing doctor's name, specialty, dept, or room
  const filteredDoctors = useMemo(() => {
    if (!doctorSearchTerm.trim()) return doctorsList;
    const q = doctorSearchTerm.toLowerCase().trim();
    return doctorsList.filter((doc) => {
      const name = doc.name.toLowerCase();
      const dept = doc.department.toLowerCase();
      const spec = (doc.specialty || '').toLowerCase();
      const room = (doc.roomNumber || '').toLowerCase();
      return name.includes(q) || dept.includes(q) || spec.includes(q) || room.includes(q);
    });
  }, [doctorsList, doctorSearchTerm]);

  // Auto-adjust consultation fee when doctor or visit type changes
  useEffect(() => {
    if (!selectedDoctor) return;
    if (visitType === 'Report Show') {
      setConsultationFee(0);
      setPaidAmount(0);
    } else if (visitType === 'Follow-up') {
      const fee = selectedDoctor.secondVisitFee ? parseFloat(selectedDoctor.secondVisitFee) : 500;
      setConsultationFee(fee);
      setPaidAmount(Math.max(0, fee - discount));
    } else {
      const fee = selectedDoctor.firstVisitFee ? parseFloat(selectedDoctor.firstVisitFee) : 1000;
      setConsultationFee(fee);
      setPaidAmount(Math.max(0, fee - discount));
    }
  }, [selectedDoctor, visitType, discount]);

  // Calculate Next Serial Number for Selected Doctor & Date
  const doctorSerialsForDate = useMemo(() => {
    if (!selectedDoctorId) return [];
    return serialsList.filter(
      (s) => s.doctorId === selectedDoctorId && s.appointmentDate === appointmentDate
    );
  }, [serialsList, selectedDoctorId, appointmentDate]);

  const nextSerialNumber = useMemo(() => {
    if (doctorSerialsForDate.length === 0) return 1;
    const maxSerial = doctorSerialsForDate.reduce((max, s) => Math.max(max, s.serialNumber || 0), 0);
    return maxSerial + 1;
  }, [doctorSerialsForDate]);

  // Daily limit & capacity progress
  const dailyLimit = selectedDoctor?.dailyPatientLimit || 30;
  const bookedCount = doctorSerialsForDate.length;
  const capacityPercent = Math.min(100, Math.round((bookedCount / dailyLimit) * 100));

  // Auto-fill existing patient
  const handleSelectExistingPatient = (patId: string) => {
    setSelectedPatientId(patId);
    const found = patientsList.find((p) => p.id === patId || p.patientId === patId);
    if (found) {
      setPatientName(found.name || '');
      setPatientPhone(found.phone || '');
      setPatientSearchTerm(found.phone ? `${found.phone} — ${found.name}` : found.name);
      setPatientAge(found.age ? String(found.age) : '');
      setPatientGender(found.gender || 'Male');
      setPatientAddress(found.address || '');
    }
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (doctorSearchRef.current && !doctorSearchRef.current.contains(e.target as Node)) {
        setIsDoctorDropdownOpen(false);
        // If user left doctor search input blank and clicked outside, restore current selected doctor's name
        if (!doctorSearchTerm.trim() && selectedDoctor) {
          setDoctorSearchTerm(selectedDoctor.name);
        }
      }
      if (patientSearchRef.current && !patientSearchRef.current.contains(e.target as Node)) {
        setIsPatientDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [doctorSearchTerm, selectedDoctor]);

  // Filtered patients for dropdown
  const filteredPatients = useMemo(() => {
    if (!patientSearchTerm.trim()) return patientsList.slice(0, 8);
    const q = patientSearchTerm.toLowerCase().trim();
    return patientsList
      .filter((p) => {
        const phone = p.phone ? p.phone.toLowerCase() : '';
        const name = p.name ? p.name.toLowerCase() : '';
        const pid = p.patientId ? p.patientId.toLowerCase() : '';
        return phone.includes(q) || name.includes(q) || pid.includes(q);
      })
      .slice(0, 10);
  }, [patientsList, patientSearchTerm]);

  // Instant Serial Query Matching ("abr query o kora jabe seral kar koto")
  const queryMatchedSerials = useMemo(() => {
    if (!querySearch.trim()) return [];
    const q = querySearch.toLowerCase().trim();
    return serialsList.filter((s) => {
      const matchPhone = s.patientPhone.toLowerCase().includes(q);
      const matchName = s.patientName.toLowerCase().includes(q);
      const matchToken = s.tokenNo.toLowerCase().includes(q);
      const matchSerial = String(s.serialNumber) === q;
      const matchDoctor = s.doctorName.toLowerCase().includes(q);
      return matchPhone || matchName || matchToken || matchSerial || matchDoctor;
    });
  }, [serialsList, querySearch]);

  // Form Submit: Confirm Serial
  const handleConfirmSerial = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedDoctor) {
      alert('Please select a doctor.');
      return;
    }
    if (!patientName.trim()) {
      alert('Patient name is required.');
      return;
    }
    if (!patientPhone.trim()) {
      alert('Patient phone number is required.');
      return;
    }

    try {
      const feeNum = consultationFee;
      const discNum = discount;
      const totalPayable = Math.max(0, feeNum - discNum);
      const paidVal = paidAmount === '' ? totalPayable : parseFloat(String(paidAmount));
      const dueVal = Math.max(0, totalPayable - paidVal);

      const res = await createSerial({
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.name,
        doctorDepartment: selectedDoctor.department,
        doctorRoomNumber: selectedDoctor.roomNumber || 'Room 101',
        doctorSerialContact: selectedDoctor.serialContactNumber || selectedDoctor.contactNumber || '01711-002233',
        patientId: selectedPatientId || undefined,
        patientName: patientName.trim(),
        patientPhone: patientPhone.trim(),
        patientAge: patientAge.trim() || undefined,
        patientGender,
        patientAddress: patientAddress.trim() || undefined,
        appointmentDate,
        visitType,
        consultationFee: feeNum,
        discount: discNum,
        paidAmount: paidVal,
        dueAmount: dueVal,
        paymentStatus: dueVal === 0 ? 'Paid' : paidVal > 0 ? 'Partial' : 'Unpaid',
        paymentMethod,
        symptoms: symptoms.trim() || undefined,
        status: 'Waiting',
      }).unwrap();

      if (res.success && res.data) {
        setRecentSuccessSerial(res.data);
        setSelectedSlipSerial(res.data);
        // Print directly from hidden iframe (same as Pharmacy POS)
        printDoctorSerialSlip(res.data);

        // Reset patient intake if in new mode
        if (intakeMode === 'new') {
          setPatientName('');
          setPatientPhone('');
          setPatientAge('');
          setPatientAddress('');
        }
        setSymptoms('');
      }
    } catch (err: any) {
      console.error('Failed to book serial:', err);
      alert(err?.data?.message || 'Failed to book serial.');
    }
  };

  // Serial list: doctor tab + search first (used for the status counts), then the status tab
  const baseListForCounts = useMemo(() => {
    let list = querySearch.trim() ? queryMatchedSerials : serialsList;
    if (selectedDoctorFilter !== 'all') list = list.filter((s) => s.doctorId === selectedDoctorFilter);
    return [...list].sort((x, y) => (x.doctorName === y.doctorName ? x.serialNumber - y.serialNumber : x.doctorName.localeCompare(y.doctorName)));
  }, [serialsList, queryMatchedSerials, querySearch, selectedDoctorFilter]);
  const displayedSerials = useMemo(
    () => (statusFilter === 'all' ? baseListForCounts : baseListForCounts.filter((s) => s.status === statusFilter)),
    [baseListForCounts, statusFilter]
  );

  // Queue board: the doctor picked in the tabs, otherwise the doctor in the booking form
  const monitorDoctorId = selectedDoctorFilter !== 'all' ? selectedDoctorFilter : selectedDoctorId;
  const monitorDoctor = doctorsList.find((d) => d.id === monitorDoctorId) || selectedDoctor;
  const monitorSerials = useMemo(
    () => serialsList.filter((s) => s.doctorId === monitorDoctor?.id).sort((a, b) => a.serialNumber - b.serialNumber),
    [serialsList, monitorDoctor]
  );
  const monitorServing = monitorSerials.find((s) => s.status === 'In Consultation');
  const monitorNext = monitorSerials.find((s) => s.status === 'Waiting');
  const monitorLimit = monitorDoctor?.dailyPatientLimit || 30;

  /** finish the patient inside (if any) and call the next waiting one */
  const callNextForMonitor = async () => {
    try {
      if (monitorServing) await updateStatus({ id: monitorServing.id, status: 'Completed' }).unwrap();
      if (monitorNext) await updateStatus({ id: monitorNext.id, status: 'In Consultation' }).unwrap();
    } catch {
      alert('Could not update the queue. Please try again.');
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden max-w-[1680px] mx-auto gap-2.5 select-none font-sans text-dark">
      {/* 1. SUCCESS NOTIFICATION BAR */}
      {recentSuccessSerial && (
        <div className="shrink-0 p-2 sm:px-3 rounded-xl bg-emerald-50 border border-emerald-300 shadow-xs flex items-center justify-between gap-3 animate-in fade-in text-xs">
          <div className="flex items-center gap-2 text-emerald-950">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              Serial Confirmed: <strong className="font-bold text-emerald-900">Serial #{recentSuccessSerial.serialNumber}</strong> (Token: <span className="font-mono">{recentSuccessSerial.tokenNo}</span>) | Patient: <strong>{recentSuccessSerial.patientName}</strong> | Doctor: <strong>{recentSuccessSerial.doctorName}</strong> ({recentSuccessSerial.doctorRoomNumber})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => printDoctorSerialSlip(recentSuccessSerial)}
              type="button"
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary text-white font-semibold hover:bg-primary-hover shadow-xs cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Token Slip</span>
            </button>
            <button
              onClick={() => {
                setSelectedSlipSerial(recentSuccessSerial);
                setIsSlipOpen(true);
              }}
              type="button"
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View Slip</span>
            </button>
            <button
              onClick={() => setRecentSuccessSerial(null)}
              type="button"
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. DUAL PANEL WORKFLOW: BOOKING (LEFT) vs QUEUE MONITOR & QUERY (RIGHT) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
        {/* ================= LEFT COLUMN: FAST SERIAL ALLOCATION FORM (5 cols) ================= */}
        <div className="lg:col-span-5 flex flex-col gap-2.5 overflow-hidden">
          <form
            onSubmit={handleConfirmSerial}
            className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
          >
            {/* Form Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-emerald-50 via-emerald-50/50 to-white border-b border-emerald-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-primary text-white flex items-center justify-center shadow-xs">
                  <Ticket className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-dark flex items-center gap-1.5">
                    <span>Doctor Serial Booking</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Queue POS
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Allocate next available queue token with instant receipt
                  </p>
                </div>
              </div>

              {/* Next Serial Callout Badge */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-primary text-white font-bold text-xs shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-200 animate-pulse" />
                <span>Next: #{String(nextSerialNumber).padStart(2, '0')}</span>
              </div>
            </div>

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
              {/* Doctor Selector & Overview Card */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Select Specialist Doctor *</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    {doctorsList.length} Doctors Available
                  </span>
                </label>

                {/* Searchable Doctor Combobox / Name Search */}
                <div ref={doctorSearchRef} className="relative">
                  <div className="relative flex items-center">
                    <Search className="h-3.5 w-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search doctor by name, specialty, chamber..."
                      value={doctorSearchTerm}
                      onFocus={() => setIsDoctorDropdownOpen(true)}
                      onChange={(e) => {
                        setDoctorSearchTerm(e.target.value);
                        setIsDoctorDropdownOpen(true);
                      }}
                      className="w-full h-9 pl-8 pr-16 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-800 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 focus:outline-hidden transition"
                    />
                    <div className="absolute right-1.5 flex items-center gap-1">
                      {doctorSearchTerm && (
                        <button
                          type="button"
                          onClick={() => {
                            setDoctorSearchTerm('');
                            setIsDoctorDropdownOpen(true);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 cursor-pointer"
                          title="Clear search"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsDoctorDropdownOpen((prev) => !prev)}
                        className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 cursor-pointer"
                        title="Toggle list"
                      >
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isDoctorDropdownOpen ? 'rotate-180 text-emerald-600' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Dropdown Menu of Filtered Doctors */}
                  {isDoctorDropdownOpen && (
                    <div className="absolute left-0 right-0 top-10 bg-white rounded-xl border border-slate-200 shadow-xl z-30 max-h-64 overflow-y-auto p-1.5 space-y-1">
                      <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                        <span>Available Doctors ({filteredDoctors.length})</span>
                        {doctorSearchTerm && (
                          <span className="text-emerald-600 font-semibold normal-case">
                            Filter: "{doctorSearchTerm}"
                          </span>
                        )}
                      </div>

                      {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doc) => {
                          const isSelected = doc.id === selectedDoctorId;
                          return (
                            <div
                              key={doc.id}
                              onClick={() => {
                                setSelectedDoctorId(doc.id);
                                setDoctorSearchTerm(doc.name);
                                setIsDoctorDropdownOpen(false);
                                if (selectedDoctorFilter === 'all') {
                                  setSelectedDoctorFilter(doc.id);
                                }
                              }}
                              className={`p-2.5 rounded-lg cursor-pointer transition flex items-center justify-between gap-3 text-xs ${
                                isSelected
                                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-950 font-bold'
                                  : 'hover:bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold">{doc.name}</span>
                                  {isSelected && (
                                    <span className="px-1.5 py-0.2 rounded bg-primary text-white text-[9px] font-bold">
                                      Selected
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-500 flex items-center gap-2 flex-wrap">
                                  <span className="text-emerald-700 font-semibold">
                                    {doc.specialty || doc.department}
                                  </span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1 font-mono">
                                    <DoorOpen className="h-2.5 w-2.5 text-slate-400" />
                                    {doc.roomNumber || 'Chamber TBA'}
                                  </span>
                                  <span>•</span>
                                  <span className="text-slate-600 font-semibold">
                                    Fee: ৳{doc.firstVisitFee || 1000}
                                  </span>
                                </div>
                              </div>

                              <div className="shrink-0 flex items-center">
                                {isSelected ? (
                                  <div className="h-5 w-5 rounded-full bg-primary text-white flex items-center justify-center">
                                    <Check className="h-3 w-3" />
                                  </div>
                                ) : (
                                  <span className="text-[10.5px] font-semibold text-emerald-600 hover:underline">
                                    Select
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-4 text-center text-slate-400 text-xs">
                          No doctor found matching "{doctorSearchTerm}".
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Doctor Chamber Information Capsule */}
                {selectedDoctor && (
                  <div className="p-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 flex items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                        <span>{selectedDoctor.name}</span>
                        <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                          {selectedDoctor.specialty || selectedDoctor.department}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 flex items-center gap-2 flex-wrap">
                        <span className="flex items-center gap-1 font-medium text-emerald-800">
                          <DoorOpen className="h-3 w-3" />
                          {selectedDoctor.roomNumber || 'Chamber 101'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <Phone className="h-3 w-3 text-slate-400" />
                          {selectedDoctor.serialContactNumber || selectedDoctor.contactNumber || '01711-002233'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-slate-500">
                          <Clock className="h-3 w-3" />
                          {selectedDoctor.consultationStartTime || '05:00 PM'} - {selectedDoctor.consultationEndTime || '09:00 PM'}
                        </span>
                      </div>
                    </div>

                    {/* Capacity Indicator */}
                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-bold text-emerald-900">
                        {bookedCount} / {dailyLimit} Booked
                      </div>
                      <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                        <div
                          className={`h-full rounded-full transition-all ${
                            capacityPercent > 85 ? 'bg-rose-500' : capacityPercent > 60 ? 'bg-amber-500' : 'bg-primary'
                          }`}
                          style={{ width: `${capacityPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Appointment Date Picker with Quick Chips */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Appointment Date</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAppointmentDate(todayStr)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                        appointmentDate === todayStr
                          ? 'bg-primary text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const tmrw = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
                        setAppointmentDate(tmrw);
                      }}
                      className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                    >
                      Tomorrow
                    </button>
                  </div>
                </div>
                <input
                  type="date"
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Patient Intake Section (Matching TestPOSPage) */}
              <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2.5">
                {/* Tabs: Existing vs New Patient */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">Patient Details</span>
                  <div className="flex items-center bg-white rounded-lg border border-slate-200 p-0.5">
                    <button
                      type="button"
                      onClick={() => setIntakeMode('existing')}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                        intakeMode === 'existing'
                          ? 'bg-primary text-white shadow-2xs'
                          : 'text-slate-600 hover:text-dark'
                      }`}
                    >
                      <UserCheck className="h-3 w-3" />
                      <span>Existing Phone</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIntakeMode('new');
                        setSelectedPatientId('');
                      }}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                        intakeMode === 'new'
                          ? 'bg-primary text-white shadow-2xs'
                          : 'text-slate-600 hover:text-dark'
                      }`}
                    >
                      <UserPlus className="h-3 w-3" />
                      <span>New Patient</span>
                    </button>
                  </div>
                </div>

                {intakeMode === 'existing' ? (
                  /* Existing Patient Live Phone/Name Search */
                  <div ref={patientSearchRef} className="relative">
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search patient by mobile number or name..."
                        value={patientSearchTerm}
                        onFocus={() => setIsPatientDropdownOpen(true)}
                        onChange={(e) => {
                          setPatientSearchTerm(e.target.value);
                          setIsPatientDropdownOpen(true);
                        }}
                        className="w-full h-8.5 pl-8 pr-7 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
                      />
                      {patientSearchTerm && (
                        <button
                          type="button"
                          onClick={() => {
                            setPatientSearchTerm('');
                            setSelectedPatientId('');
                            setPatientName('');
                            setPatientPhone('');
                          }}
                          className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Dropdown Results */}
                    {isPatientDropdownOpen && filteredPatients.length > 0 && (
                      <div className="absolute left-0 right-0 top-10 bg-white rounded-xl border border-slate-200 shadow-xl z-20 max-h-48 overflow-y-auto p-1 divide-y divide-slate-100">
                        {filteredPatients.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => {
                              handleSelectExistingPatient(p.id);
                              setIsPatientDropdownOpen(false);
                            }}
                            className="p-2 hover:bg-emerald-50 rounded-lg cursor-pointer transition flex items-center justify-between text-xs"
                          >
                            <div>
                              <div className="font-bold text-dark">{p.name}</div>
                              <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5">
                                <Phone className="h-2.5 w-2.5 text-emerald-600" />
                                {p.phone}
                                <span>•</span>
                                <span>{p.gender || 'Male'}, {p.age ? `${p.age} yrs` : 'N/A'}</span>
                              </div>
                            </div>
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {p.patientId || p.id.slice(0, 8)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Patient Information Fields */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Patient Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Rahim Uddin"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      required
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Mobile Number *</label>
                    <input
                      type="tel"
                      placeholder="017xxxxxxxx"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      required
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-mono font-medium focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Age (Years)</label>
                    <input
                      type="number"
                      placeholder="e.g. 45"
                      value={patientAge}
                      onChange={(e) => setPatientAge(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Gender</label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Address / City</label>
                    <input
                      type="text"
                      placeholder="Dhanmondi, Dhaka"
                      value={patientAddress}
                      onChange={(e) => setPatientAddress(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Consultation Type & Financials */}
              <div className="p-3 rounded-xl border border-slate-200/80 bg-white space-y-2.5">
                <span className="text-[11px] font-bold text-slate-700">Consultation Category & Fees</span>

                {/* Visit Type Chips */}
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {(['First Visit', 'Follow-up', 'Report Show', 'Emergency'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setVisitType(type)}
                      className={`py-1.5 px-1 rounded-lg text-[10.5px] font-bold transition cursor-pointer border ${
                        visitType === type
                          ? 'bg-primary text-white border-emerald-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {type === 'First Visit'
                        ? '1st Visit'
                        : type === 'Follow-up'
                        ? '2nd / Follow-up'
                        : type === 'Report Show'
                        ? 'Report Free'
                        : 'Emergency'}
                    </button>
                  ))}
                </div>

                {/* Billing Grid */}
                <div className="grid grid-cols-4 gap-2 pt-1 text-xs">
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500">Doctor Fee (৳)</label>
                    <input
                      type="number"
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(parseFloat(e.target.value) || 0)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-dark focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500">Discount (৳)</label>
                    <input
                      type="number"
                      value={discount}
                      onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-dark focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500">Paid Amount (৳)</label>
                    <input
                      type="number"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-800 focus:outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-slate-500">Payment Via</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full h-8 px-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:outline-hidden"
                    >
                      <option value="Cash">Cash</option>
                      <option value="bKash">bKash</option>
                      <option value="Nagad">Nagad</option>
                      <option value="Card">Card</option>
                    </select>
                  </div>
                </div>

                {/* Symptoms / Chief Complaints */}
                <div className="space-y-1 pt-1">
                  <label className="text-[10px] font-semibold text-slate-500">
                    Chief Complaint / Clinical Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Eye redness, itching, vision checkup..."
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    className="w-full h-7.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Form Action Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs">
                <span className="text-slate-500">Issuing Serial: </span>
                <strong className="text-emerald-700 font-extrabold text-sm">
                  #{String(nextSerialNumber).padStart(2, '0')}
                </strong>
                <span className="text-slate-400 font-mono text-[11px] ml-1">
                  ({appointmentDate})
                </span>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-sm shadow-primary/25 transition cursor-pointer disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>{isSubmitting ? 'Confirming...' : `Confirm & Issue Serial #${nextSerialNumber}`}</span>
              </button>
            </div>
          </form>
        </div>

        {/* ================= RIGHT COLUMN: QUEUE (7 cols) ================= */}
        <div className="lg:col-span-7 flex flex-col gap-2.5 overflow-hidden">
          {/* Search + doctor tabs */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-[0_2px_14px_rgba(15,23,42,0.04)] shrink-0 space-y-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Find a serial: phone, name, serial no. or scan token (SRL-…) + Enter"
                value={querySearch}
                onChange={(e) => setQuerySearch(e.target.value)}
                onKeyDown={(e) => {
                  // Typed/scanned token + Enter opens the slip, even for another date
                  // (a fast hardware scan is already handled by the global scanner)
                  if (e.key !== 'Enter' || e.defaultPrevented) return;
                  const code = querySearch.trim();
                  if (!/^SRL-/i.test(code)) return;
                  e.preventDefault();
                  lookupToken(code)
                    .unwrap()
                    .then((found) => {
                      setSelectedSlipSerial(found);
                      setIsSlipOpen(true);
                    })
                    .catch(() => {});
                }}
                className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium focus:bg-white focus:border-primary focus:outline-hidden"
              />
              {querySearch && (
                <button
                  type="button"
                  onClick={() => setQuerySearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Doctor tabs: click one to see only that doctor's queue */}
            <div className="flex gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'thin' }}>
              <button
                type="button"
                onClick={() => setSelectedDoctorFilter('all')}
                className={`shrink-0 h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                  selectedDoctorFilter === 'all' ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                All doctors
                <span className={`px-1.5 rounded-md text-[10px] font-bold ${selectedDoctorFilter === 'all' ? 'bg-white/20' : 'bg-slate-100'}`}>{serialsList.length}</span>
              </button>
              {doctorsList.map((d) => {
                const mine = serialsList.filter((s) => s.doctorId === d.id);
                const waiting = mine.filter((s) => s.status === 'Waiting').length;
                const on = selectedDoctorFilter === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDoctorFilter(d.id)}
                    title={`${d.name} · ${d.roomNumber || ''}`}
                    className={`shrink-0 h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                      on ? 'bg-primary text-white border-primary' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="max-w-[150px] truncate">{d.name}</span>
                    <span className={`px-1.5 rounded-md text-[10px] font-bold ${on ? 'bg-white/20' : waiting ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                      {waiting}/{mine.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Queue board for one doctor */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-[0_2px_14px_rgba(15,23,42,0.04)] shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Stethoscope className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{monitorDoctor?.name || 'Select a doctor'}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {monitorDoctor?.roomNumber || 'Room —'} · queue for {appointmentDate === todayStr ? 'today' : appointmentDate}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-slate-500">
                  {monitorSerials.length}/{monitorLimit} booked
                </span>
                <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${monitorSerials.length >= monitorLimit ? 'bg-rose-500' : 'bg-primary'}`}
                    style={{ width: `${Math.min(100, (monitorSerials.length / Math.max(1, monitorLimit)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1.2fr_1fr] gap-2.5">
              {/* Inside now */}
              <div className="rounded-2xl bg-sky-50 border border-sky-100 p-3 flex items-center gap-3">
                <div className="h-14 w-14 rounded-2xl bg-white border border-sky-200 flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px] font-bold text-sky-600 uppercase">Inside</span>
                  <span className="text-xl font-black text-sky-800 leading-none">{monitorServing ? `#${monitorServing.serialNumber}` : '—'}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] font-bold uppercase tracking-wide text-sky-700">With the doctor</div>
                  <div className="text-xs font-semibold text-slate-800 truncate">{monitorServing ? monitorServing.patientName : 'Nobody inside'}</div>
                  {monitorServing && (
                    <button
                      type="button"
                      onClick={() => updateStatus({ id: monitorServing.id, status: 'Completed' })}
                      className="mt-1.5 h-7 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Mark done
                    </button>
                  )}
                </div>
              </div>

              {/* Next */}
              <div className="rounded-2xl bg-amber-50 border border-amber-100 p-3 flex items-center gap-3">
                <div className="h-14 w-14 rounded-2xl bg-white border border-amber-200 flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px] font-bold text-amber-600 uppercase">Next</span>
                  <span className="text-xl font-black text-amber-800 leading-none">{monitorNext ? `#${monitorNext.serialNumber}` : '—'}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] font-bold uppercase tracking-wide text-amber-700">Waiting next</div>
                  <div className="text-xs font-semibold text-slate-800 truncate">{monitorNext ? monitorNext.patientName : 'No one waiting'}</div>
                  {monitorNext && (
                    <button
                      type="button"
                      onClick={callNextForMonitor}
                      className="mt-1.5 h-7 px-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" /> {monitorServing ? 'Done & call next' : 'Call in'}
                    </button>
                  )}
                </div>
              </div>

              {/* Counters */}
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3 grid grid-cols-3 text-center items-center">
                {[
                  { k: 'Waiting', v: monitorSerials.filter((s) => s.status === 'Waiting').length, c: 'text-amber-700' },
                  { k: 'Done', v: monitorSerials.filter((s) => s.status === 'Completed').length, c: 'text-emerald-700' },
                  { k: 'Total', v: monitorSerials.length, c: 'text-slate-900' },
                ].map((x) => (
                  <div key={x.k}>
                    <div className={`text-xl font-black ${x.c}`}>{x.v}</div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">{x.k}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Serial list */}
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.04)] flex flex-col overflow-hidden">
            <div className="px-3 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="text-xs font-bold text-slate-800">
                Serials · {appointmentDate === todayStr ? 'Today' : appointmentDate}
                {querySearch.trim() && <span className="font-normal text-slate-500"> · matching "{querySearch.trim()}"</span>}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {(['all', 'Waiting', 'In Consultation', 'Completed', 'Cancelled'] as const).map((st) => {
                  const count = st === 'all' ? baseListForCounts.length : baseListForCounts.filter((s) => s.status === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'all' ? 'All' : st === 'In Consultation' ? 'Inside' : st}
                      <span className={`text-[10px] ${statusFilter === st ? 'text-white/70' : 'text-slate-400'}`}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {serialsLoading ? (
                <div className="p-8 text-center text-slate-400 text-xs">Loading serials…</div>
              ) : displayedSerials.length === 0 ? (
                <div className="p-10 text-center text-slate-400 text-xs">
                  <Ticket className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  {querySearch.trim() ? `No serial matches "${querySearch.trim()}".` : 'No serials here yet. Book one on the left.'}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {displayedSerials.map((s) => {
                    const tone =
                      s.status === 'Waiting'
                        ? { badge: 'bg-amber-50 text-amber-800 border-amber-200', pill: 'bg-amber-50 text-amber-700', label: 'Waiting' }
                        : s.status === 'In Consultation'
                        ? { badge: 'bg-sky-600 text-white border-sky-600', pill: 'bg-sky-50 text-sky-700', label: 'Inside' }
                        : s.status === 'Completed'
                        ? { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', pill: 'bg-emerald-50 text-emerald-700', label: 'Done' }
                        : { badge: 'bg-slate-50 text-slate-400 border-slate-200', pill: 'bg-slate-100 text-slate-500', label: 'Cancelled' };
                    const due = Number(s.dueAmount) || 0;
                    return (
                      <li key={s.id} className={`px-3 py-2.5 flex items-center gap-3 hover:bg-slate-50/70 transition ${s.status === 'Cancelled' ? 'opacity-60' : ''}`}>
                        <div className={`h-11 w-11 rounded-xl border flex flex-col items-center justify-center shrink-0 ${tone.badge}`}>
                          <span className="text-base font-black leading-none">#{s.serialNumber}</span>
                          <span className="text-[8.5px] font-semibold opacity-80 mt-0.5">{s.estimatedTime}</span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">{s.patientName}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${tone.pill}`}>{tone.label}</span>
                            {s.visitType !== 'First Visit' && (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-violet-50 text-violet-700">{s.visitType}</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            <Phone className="h-3 w-3 inline -mt-0.5" /> {s.patientPhone}
                            {s.patientAge ? ` · ${s.patientAge}y` : ''}
                            {s.patientGender ? ` · ${s.patientGender}` : ''}
                            {selectedDoctorFilter === 'all' && (
                              <>
                                {' · '}
                                <span className="text-slate-600 font-medium">{s.doctorName}</span> ({s.doctorRoomNumber})
                              </>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0 hidden md:block">
                          <div className="text-xs font-bold font-mono text-slate-800">৳{Number(s.paidAmount || 0).toLocaleString()}</div>
                          <div className={`text-[10px] font-semibold ${due > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {due > 0 ? `Due ৳${due.toLocaleString()}` : s.paymentMethod}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {s.status === 'Waiting' && (
                            <button
                              type="button"
                              onClick={() => updateStatus({ id: s.id, status: 'In Consultation' })}
                              className="h-7 px-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              title="Send this patient to the doctor"
                            >
                              <Play className="h-3 w-3" /> Call in
                            </button>
                          )}
                          {s.status === 'In Consultation' && (
                            <button
                              type="button"
                              onClick={() => updateStatus({ id: s.id, status: 'Completed' })}
                              className="h-7 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCheck className="h-3 w-3" /> Done
                            </button>
                          )}
                          {(s.status === 'Cancelled' || s.status === 'Completed') && (
                            <button
                              type="button"
                              onClick={() => updateStatus({ id: s.id, status: 'Waiting' })}
                              className="h-7 px-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                              title="Put back in the waiting list"
                            >
                              <RotateCcw className="h-3 w-3" /> Back to queue
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => printDoctorSerialSlip(s)}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary hover:bg-slate-100 transition cursor-pointer"
                            title="Print token slip"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          {s.status === 'Waiting' && (
                            <button
                              type="button"
                              onClick={() => updateStatus({ id: s.id, status: 'Cancelled' })}
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                              title="Cancel (patient did not come)"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete serial #${s.serialNumber} for ${s.patientName}? This removes it completely.`)) {
                                deleteSerial(s.id);
                              }
                            }}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete serial"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. PRINTABLE TOKEN SLIP MODAL */}
      <DoctorSerialSlipModal
        isOpen={isSlipOpen}
        onClose={() => setIsSlipOpen(false)}
        serial={selectedSlipSerial}
      />
    </div>
  );
};

export default DoctorSerialsPage;
