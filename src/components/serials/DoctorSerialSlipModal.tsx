import React, { useEffect, useRef } from 'react';
import {
  Printer,
  X,
  Building2,
  Calendar,
  CheckCircle2,
  Stethoscope,
  Clock,
  Phone,
  DoorOpen,
  User,
  ShieldCheck,
} from 'lucide-react';
import type { DoctorSerial } from '../../store/api/serialApi';
import { printDoctorSerialReceipt80mm } from '../../lib/printHospitalSlips';
import { barcodeSvg } from '../../lib/barcode';

interface DoctorSerialSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  serial: DoctorSerial | null;
  autoPrint?: boolean;
}

export const printDoctorSerialSlip = (serial: DoctorSerial) => {
  printDoctorSerialReceipt80mm(serial);
};

export const DoctorSerialSlipModal: React.FC<DoctorSerialSlipModalProps> = ({
  isOpen,
  onClose,
  serial,
  autoPrint = false,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);
  const printedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !serial) {
      printedKeyRef.current = null;
      return;
    }
    if (autoPrint && printedKeyRef.current !== serial.tokenNo) {
      printedKeyRef.current = serial.tokenNo;
      printDoctorSerialSlip(serial);
    }
  }, [isOpen, serial, autoPrint]);

  if (!isOpen || !serial) return null;

  const handlePrint = () => {
    printDoctorSerialSlip(serial);
  };

  const formattedDate = new Date(serial.appointmentDate).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in select-none">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Bar */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
              <Stethoscope className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-dark">Doctor Serial Token Slip</h3>
              <p className="text-[11px] text-slate-500 font-mono">Token: {serial.tokenNo}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 shadow-xs cursor-pointer transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Token (80mm)</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="p-1 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-dark transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div ref={printAreaRef} className="p-5 overflow-y-auto space-y-4">
          {/* Hospital Header */}
          <div className="flex flex-col items-center text-center pb-3 border-b border-slate-200">
            <div className="flex items-center justify-center gap-2.5">
              <img
                src="/logo.png"
                alt="Netro Adhunik Eye Hospital"
                className="h-10 w-10 rounded-full object-cover shrink-0 border border-emerald-100 shadow-xs"
              />
              <div className="text-left">
                <h2 className="text-base font-black tracking-tight leading-tight">
                  <span className="text-dark">Netro Adhunik </span>
                  <span className="text-primary">Eye Hospital</span>
                </h2>
                <p className="text-[11px] font-semibold text-slate-400 leading-tight">
                  নেত্র আধুনিক চক্ষু হাসপাতাল
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 mt-1.5">
              Specialist Consultation Chambers &amp; Smart Outpatient Queue
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              House 42, Road 11, Banani, Dhaka-1213, Bangladesh | Hotline: +880 9610-000999
            </p>
          </div>

          {/* Large Serial Badge Display */}
          <div className="bg-gradient-to-br from-teal-700 to-teal-800 text-white rounded-xl p-4 text-center shadow-md">
            <span className="text-[11px] font-semibold tracking-wider uppercase opacity-90">
              Allocated Serial Number
            </span>
            <div className="text-5xl font-black tracking-tight my-1">
              #{String(serial.serialNumber).padStart(2, '0')}
            </div>
            <div className="flex items-center justify-center gap-3 text-xs opacity-95 flex-wrap">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-teal-300" />
                {formattedDate}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-teal-300" />
                Est. Time: {serial.estimatedTime}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <DoorOpen className="h-3.5 w-3.5 text-teal-300" />
                {serial.doctorRoomNumber}
              </span>
            </div>
          </div>

          {/* Scannable Barcode */}
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white py-2.5">
            <div
              className="[&>svg]:max-w-full [&>svg]:h-auto"
              dangerouslySetInnerHTML={{ __html: barcodeSvg(serial.tokenNo, { height: 52, moduleWidth: 1.6 }) }}
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Scan this barcode anywhere in the system to open this serial
            </p>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Doctor Card */}
            <div className="p-3 rounded-xl border border-teal-100 bg-teal-50/50 space-y-1.5">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wide">
                Assigned Specialist
              </span>
              <div className="font-bold text-dark text-sm">{serial.doctorName}</div>
              <p className="text-teal-700 font-medium">{serial.doctorDepartment}</p>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-md">
                <DoorOpen className="h-3 w-3" />
                {serial.doctorRoomNumber}
              </div>
              <p className="text-slate-500 text-[11px] flex items-center gap-1 pt-1">
                <Phone className="h-3 w-3 text-teal-600" />
                Serial Phone: {serial.doctorSerialContact || '+880 9610-000999'}
              </p>
            </div>

            {/* Patient Card */}
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                Patient Info
              </span>
              <div className="font-bold text-dark text-sm">{serial.patientName}</div>
              <p className="text-slate-600 font-mono text-[11px] flex items-center gap-1">
                <Phone className="h-3 w-3 text-slate-400" />
                {serial.patientPhone}
              </p>
              <p className="text-slate-500 text-[11px]">
                ID: <span className="font-mono font-semibold">{serial.patientId || 'N/A'}</span> •{' '}
                {serial.patientGender}, {serial.patientAge ? `${serial.patientAge} yrs` : 'N/A'}
              </p>
              {serial.symptoms && (
                <p className="text-slate-600 text-[11px] italic bg-white p-1.5 rounded border border-slate-200">
                  "{serial.symptoms}"
                </p>
              )}
            </div>
          </div>

          {/* Fees & Billing Box */}
          <div className="p-3 rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
              <span className="font-medium text-slate-600">
                Consultation Type: <strong>{serial.visitType}</strong>
              </span>
              <span className="font-mono text-slate-500">Method: {serial.paymentMethod}</span>
            </div>
            <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs">
              <div>
                <span className="text-[10px] text-slate-400">Doctor Fee</span>
                <p className="font-semibold text-slate-700">৳{serial.consultationFee}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400">Discount</span>
                <p className="font-semibold text-slate-700">৳{serial.discount}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400">Paid</span>
                <p className="font-bold text-teal-700">৳{serial.paidAmount}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400">Status</span>
                <p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      serial.paymentStatus === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {serial.paymentStatus}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Bengali Patient Notice */}
          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
            <p className="font-semibold text-amber-950 mb-0.5">রোগীদের বিশেষ নির্দেশনা:</p>
            অনুগ্রহ করে সিরিয়ালের সময় অনুযায়ী ১৫ মিনিট পূর্বে চেম্বার{' '}
            <strong>{serial.doctorRoomNumber}</strong> এর সামনে উপস্থিত থাকুন। আপনার সিরিয়াল ঘোষণা
            হওয়ার পর টোকেনটি ডাক্তারের সহকারীর নিকট জমা দিন।
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Current Queue Status: <strong className="text-teal-700">{serial.status}</strong></span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              type="button"
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition cursor-pointer font-medium"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              type="button"
              className="px-4 py-1.5 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Slip</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

