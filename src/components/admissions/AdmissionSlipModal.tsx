import React, { useEffect, useRef } from 'react';
import {
  Printer,
  X,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import type { InpatientAdmission } from '../../store/api/admissionApi';
import { printAdmissionReceipt80mm } from '../../lib/printHospitalSlips';

interface AdmissionSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  admission: InpatientAdmission | null;
  autoPrint?: boolean;
}

export const printAdmissionSlip = (admission: InpatientAdmission) => {
  printAdmissionReceipt80mm(admission);
};

export const AdmissionSlipModal: React.FC<AdmissionSlipModalProps> = ({
  isOpen,
  onClose,
  admission,
  autoPrint = false,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);
  const printedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !admission) {
      printedKeyRef.current = null;
      return;
    }
    if (autoPrint && printedKeyRef.current !== admission.admissionNo) {
      printedKeyRef.current = admission.admissionNo;
      printAdmissionSlip(admission);
    }
  }, [isOpen, admission, autoPrint]);

  if (!isOpen || !admission) return null;

  const extraCharges = Array.isArray(admission.extraCharges) ? admission.extraCharges : [];

  const handlePrint = () => {
    printAdmissionSlip(admission);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs overflow-hidden">
      {/* Modal Container: Responsive height, flex column, sticky header, internal scroll */}
      <div className="relative w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden my-auto">
        
        {/* Screen Header Controls (Sticky Top - Never cut off!) */}
        <div className="sticky top-0 z-30 shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 bg-white border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
              Official Digital Slip
            </span>
            <span className="text-xs text-slate-500 font-mono font-semibold">
              {admission.admissionNo}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              type="button"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition shadow-sm cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print Slip (80mm)</span>
            </button>
            <button
              onClick={onClose}
              type="button"
              className="p-2 rounded-xl text-slate-400 hover:text-dark hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Modal Body on Screen */}
        <div
          ref={printAreaRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 text-dark font-sans space-y-4 sm:space-y-5"
        >
          {/* Hospital Brand Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b-2 border-slate-100">
            <div>
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.png"
                  alt="Netro Adhunik Eye Hospital"
                  className="h-10 w-10 sm:h-12 sm:w-12 rounded-full object-cover shrink-0 border border-emerald-100 shadow-xs"
                />
                <div>
                  <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight">
                    Netro Adhunik Eye Hospital
                  </h1>
                  <p className="text-[10px] sm:text-[11px] font-semibold text-primary tracking-wide">
                    INPATIENT DEPARTMENT (IPD) ADMISSION & BILLING VOUCHER
                  </p>
                </div>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5">
                House 42, Road 11, Banani, Dhaka-1213, Bangladesh
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500">
                Emergency Hotline: +880 9610-000999 | IPD Desk: Ext. 402
              </p>
            </div>

            {/* Admission No & Badge */}
            <div className="sm:text-right flex sm:flex-col justify-between items-center sm:items-end">
              <div>
                <div className="inline-block bg-slate-900 text-white font-mono text-xs font-bold px-3 py-1 rounded-lg mb-1">
                  {admission.admissionNo}
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-500">
                  Date:{' '}
                  {new Date(admission.admissionDate).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <div className="mt-1">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    admission.status === 'Admitted'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {admission.status.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Patient Profile & Inpatient Assignment Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50/90 border border-slate-200/80 text-xs">
            {/* Patient Info */}
            <div className="space-y-1.5 sm:border-r border-slate-200/70 sm:pr-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Patient ID:</span>
                <span className="font-mono font-bold text-primary">
                  {admission.patientUniqueId || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Patient Name:</span>
                <span className="font-bold text-slate-900">{admission.patientName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Age / Gender:</span>
                <span className="font-semibold text-slate-800">
                  {admission.patientAge ? `${admission.patientAge} Yrs` : 'N/A'} /{' '}
                  {admission.patientGender || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Contact Phone:</span>
                <span className="font-semibold text-slate-800">
                  {admission.patientPhone || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Guardian:</span>
                <span className="font-semibold text-slate-800">
                  {admission.guardianName
                    ? `${admission.guardianName} (${admission.guardianRelation || 'Relation'})`
                    : 'N/A'}
                </span>
              </div>
            </div>

            {/* Inpatient Stay & Doctor Info */}
            <div className="space-y-1.5 sm:pl-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Assigned Bed:</span>
                <span className="px-2 py-0.5 rounded-md bg-primary text-white font-bold text-[11px]">
                  {admission.bedNumber || 'Bed 1'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Room & Ward:</span>
                <span className="font-bold text-slate-900">
                  Room {admission.roomNumber || 'N/A'} ({admission.roomName || 'IPD Cabin'})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Per-Day Rate:</span>
                <span className="font-semibold text-slate-800">
                  ৳{parseFloat(String(admission.perDayCharge || 0)).toLocaleString()} / day
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Attending Doctor:</span>
                <span className="font-bold text-slate-900">
                  {admission.doctorName || 'Dr. On Duty'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Department:</span>
                <span className="font-semibold text-slate-700">
                  {admission.department || 'General Medicine'}
                </span>
              </div>
            </div>
          </div>

          {/* Procedure & Diagnosis if any */}
          {(admission.operationName || admission.diagnosis) && (
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs space-y-1">
              {admission.operationName && (
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-900">Surgical Procedure:</span>
                  <span className="font-semibold text-amber-950">{admission.operationName}</span>
                </div>
              )}
              {admission.diagnosis && (
                <div className="text-slate-700">
                  <span className="font-semibold text-slate-900">Provisional Diagnosis: </span>
                  {admission.diagnosis}
                </div>
              )}
            </div>
          )}

          {/* Financial Breakdown Table */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-primary text-white font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2 sm:py-2.5 px-3 sm:px-4">Charge Description</th>
                  <th className="py-2 sm:py-2.5 px-3 sm:px-4 text-center">Unit / Rate</th>
                  <th className="py-2 sm:py-2.5 px-3 sm:px-4 text-right">Amount (BDT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-white">
                  <td className="py-2 sm:py-2.5 px-3 sm:px-4 font-semibold text-slate-800">
                    Inpatient Admission & Registration Fee
                  </td>
                  <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-center text-slate-500">One-time</td>
                  <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-right font-semibold text-slate-900">
                    ৳{parseFloat(String(admission.admissionFee || 0)).toFixed(2)}
                  </td>
                </tr>

                <tr className="bg-slate-50/80">
                  <td className="py-2 sm:py-2.5 px-3 sm:px-4 font-semibold text-slate-800">
                    Room / Cabin Charge (Day 1)
                  </td>
                  <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-center text-slate-500">1 Day</td>
                  <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-right font-semibold text-slate-900">
                    ৳{parseFloat(String(admission.roomCharge || admission.perDayCharge || 0)).toFixed(2)}
                  </td>
                </tr>

                {parseFloat(String(admission.operationCharge || 0)) > 0 && (
                  <tr className="bg-white">
                    <td className="py-2 sm:py-2.5 px-3 sm:px-4 font-semibold text-slate-800">
                      Surgical / Procedure Fee ({admission.operationName})
                    </td>
                    <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-center text-slate-500">Procedure</td>
                    <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-right font-semibold text-slate-900">
                      ৳{parseFloat(String(admission.operationCharge)).toFixed(2)}
                    </td>
                  </tr>
                )}

                {extraCharges.map((c, idx) => (
                  <tr
                    key={idx}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'}
                  >
                    <td className="py-2 sm:py-2.5 px-3 sm:px-4 font-medium text-slate-700">
                      Extra: {c.key}
                    </td>
                    <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-center text-slate-500">
                      {c.unit || 'Service'}
                    </td>
                    <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-right font-semibold text-slate-900">
                      ৳{parseFloat(String(c.value)).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Financial Ledger Summary */}
            <div className="bg-slate-50 p-3.5 sm:p-4 border-t border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Gross Amount:</span>
                <span className="font-semibold text-slate-800">
                  ৳{parseFloat(String(admission.subtotal || 0)).toLocaleString()}
                </span>
              </div>

              {parseFloat(String(admission.discountAmount || 0)) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Special Hospital Discount:</span>
                  <span className="font-semibold">
                    -৳{parseFloat(String(admission.discountAmount || 0)).toLocaleString()}
                  </span>
                </div>
              )}

              <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Grand Total:</span>
                <span className="text-base sm:text-lg text-primary font-black">
                  ৳{parseFloat(String(admission.grandTotal || 0)).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between text-xs text-slate-700 pt-1">
                <span>
                  Advance Deposit Paid ({admission.paymentMethod || 'Cash'}):
                </span>
                <span className="font-bold text-emerald-700">
                  ৳{parseFloat(String(admission.advancePayment || 0)).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between text-xs font-bold pt-1 border-t border-slate-200">
                <span>Outstanding Balance Due:</span>
                <span
                  className={
                    parseFloat(String(admission.dueAmount || 0)) > 0
                      ? 'text-rose-600 font-black text-sm'
                      : 'text-emerald-600'
                  }
                >
                  ৳{parseFloat(String(admission.dueAmount || 0)).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Authorization & Signatures */}
          <div className="grid grid-cols-2 gap-6 pt-6 sm:pt-8 mt-4 sm:mt-6 border-t border-slate-200 text-center text-xs">
            <div>
              <div className="w-28 sm:w-36 mx-auto border-b border-slate-400 mb-1"></div>
              <p className="font-semibold text-slate-700">Billing Officer / Cashier</p>
              <p className="text-[10px] text-slate-400">Netro Adhunik Eye Hospital IPD</p>
            </div>
            <div>
              <div className="w-28 sm:w-36 mx-auto border-b border-slate-400 mb-1"></div>
              <p className="font-semibold text-slate-700">Patient / Guardian Signature</p>
              <p className="text-[10px] text-slate-400">Acknowledged & Accepted</p>
            </div>
          </div>

          {/* Disclaimer */}
          <p className="text-[9px] sm:text-[10px] text-center text-slate-400 pt-1">
            This is a computer-generated inpatient billing slip. Retain this slip for all
            subsequent medical investigations, consultations, and discharge settlements.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdmissionSlipModal;
