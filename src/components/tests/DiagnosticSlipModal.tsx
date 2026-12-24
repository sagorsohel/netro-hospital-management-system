import React, { useEffect, useRef } from 'react';
import {
  Printer,
  X,
  Building2,
  Calendar,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import type { DiagnosticInvoice } from '../../store/api/diagnosticInvoiceApi';
import { printDiagnosticReceipt80mm } from '../../lib/printHospitalSlips';

interface DiagnosticSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: DiagnosticInvoice | null;
  autoPrint?: boolean;
}

export const printDiagnosticSlip = (invoice: DiagnosticInvoice) => {
  printDiagnosticReceipt80mm(invoice);
};

export const DiagnosticSlipModal: React.FC<DiagnosticSlipModalProps> = ({
  isOpen,
  onClose,
  invoice,
  autoPrint = false,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);
  const printedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !invoice) {
      printedKeyRef.current = null;
      return;
    }
    if (autoPrint && printedKeyRef.current !== invoice.invoiceNo) {
      printedKeyRef.current = invoice.invoiceNo;
      printDiagnosticSlip(invoice);
    }
  }, [isOpen, invoice, autoPrint]);

  if (!isOpen || !invoice) return null;

  const items = Array.isArray(invoice.items) ? invoice.items : [];

  const handlePrint = () => {
    printDiagnosticSlip(invoice);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs overflow-hidden">
      {/* Modal Container: Responsive height, flex column, sticky header, internal scroll */}
      <div className="relative w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden my-auto">
        
        {/* Screen Header Controls (Sticky Top) */}
        <div className="sticky top-0 z-30 shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 bg-white border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
              Diagnostic Lab Slip
            </span>
            <span className="text-xs text-slate-500 font-mono font-semibold">
              {invoice.invoiceNo}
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
                    PATHOLOGY & DIAGNOSTIC INVESTIGATION INVOICE
                  </p>
                </div>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5">
                House 42, Road 11, Banani, Dhaka-1213, Bangladesh
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500">
                Diagnostics Hotline: +880 9610-000999 | Sample Lab: Ext. 302
              </p>
            </div>

            {/* Invoice No & Badge */}
            <div className="sm:text-right flex sm:flex-col justify-between items-center sm:items-end">
              <div>
                <div className="inline-block bg-slate-900 text-white font-mono text-xs font-bold px-3 py-1 rounded-lg mb-1">
                  {invoice.invoiceNo}
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-500">
                  Date:{' '}
                  {new Date(invoice.createdAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <div className="mt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" />
                  {invoice.sampleStatus.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Patient Profile & Doctor Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50/90 border border-slate-200/80 text-xs">
            {/* Patient Info */}
            <div className="space-y-1.5 sm:border-r border-slate-200/70 sm:pr-4">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Patient ID:</span>
                <span className="font-mono font-bold text-primary">
                  {invoice.patientUniqueId || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Patient Name:</span>
                <span className="font-bold text-slate-900">{invoice.patientName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Age / Gender:</span>
                <span className="font-semibold text-slate-800">
                  {invoice.patientAge ? `${invoice.patientAge} Yrs` : 'N/A'} /{' '}
                  {invoice.patientGender || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Contact Phone:</span>
                <span className="font-semibold text-slate-800">
                  {invoice.patientPhone || 'N/A'}
                </span>
              </div>
            </div>

            {/* Doctor & Delivery Info */}
            <div className="space-y-1.5 sm:pl-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Ref. Physician:</span>
                <span className="font-bold text-slate-900">
                  {invoice.doctorName || 'Dr. Medical Officer'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Expected Delivery:</span>
                <span className="font-bold text-primary">
                  {invoice.deliveryDate || 'Tomorrow'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Tests Count:</span>
                <span className="font-semibold text-slate-800">
                  {items.length} Test(s) Ordered
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Payment Status:</span>
                <span
                  className={`font-bold ${
                    parseFloat(String(invoice.dueAmount || 0)) > 0
                      ? 'text-rose-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {invoice.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Test Items Table */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-primary text-white font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2 sm:py-2.5 px-3 text-center w-10">#</th>
                  <th className="py-2 sm:py-2.5 px-3 sm:px-4">Test Description</th>
                  <th className="py-2 sm:py-2.5 px-2 text-right">Rate</th>
                  <th className="py-2 sm:py-2.5 px-2 text-center">Qty</th>
                  <th className="py-2 sm:py-2.5 px-2 text-right">Disc</th>
                  <th className="py-2 sm:py-2.5 px-3 sm:px-4 text-right">Total (BDT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((t, idx) => {
                  const unitPrice = parseFloat(String(t.price || 0));
                  const qty = parseInt(String(t.quantity || 1)) || 1;
                  const itemDisc = parseFloat(String(t.discountAmount || 0));
                  const itemTotal = parseFloat(String(t.finalAmount || (unitPrice * qty - itemDisc)));

                  return (
                    <tr
                      key={idx}
                      className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'}
                    >
                      <td className="py-2 sm:py-2.5 px-3 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2 sm:py-2.5 px-3 sm:px-4 font-semibold text-slate-900">
                        {t.testName}
                        <div className="text-[10px] text-slate-400 font-normal flex items-center gap-1.5 mt-0.5">
                          <span>{t.category || 'Pathology'}</span>
                          {t.roomNumber && (
                            <>
                              <span>•</span>
                              <span>Room: {t.roomNumber}</span>
                            </>
                          )}
                          <span>•</span>
                          <span>Delivery: {t.deliveryDate || invoice.deliveryDate || 'Tomorrow'}</span>
                        </div>
                      </td>
                      <td className="py-2 sm:py-2.5 px-2 text-right font-medium text-slate-600">
                        ৳{unitPrice.toFixed(2)}
                      </td>
                      <td className="py-2 sm:py-2.5 px-2 text-center font-bold text-slate-800">
                        {qty}
                      </td>
                      <td className="py-2 sm:py-2.5 px-2 text-right text-emerald-600 font-semibold">
                        {itemDisc > 0 ? `-৳${itemDisc.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-2 sm:py-2.5 px-3 sm:px-4 text-right font-bold text-slate-900">
                        ৳{itemTotal.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Financial Ledger Summary */}
            <div className="bg-slate-50 p-3.5 sm:p-4 border-t border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Gross:</span>
                <span className="font-semibold text-slate-800">
                  ৳{parseFloat(String(invoice.subtotal || 0)).toLocaleString()}
                </span>
              </div>

              {parseFloat(String(invoice.discountAmount || 0)) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Special Diagnostic Discount:</span>
                  <span className="font-semibold">
                    -৳{parseFloat(String(invoice.discountAmount || 0)).toLocaleString()}
                  </span>
                </div>
              )}

              {parseFloat(String(invoice.discountAmount || 0)) > 0 && invoice.notes && (
                <p className="text-[11px] text-slate-600 italic bg-amber-50 border border-amber-200 rounded px-2 py-1">
                  Discount note: {invoice.notes}
                </p>
              )}

              <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Grand Total:</span>
                <span className="text-base sm:text-lg text-primary font-black">
                  ৳{parseFloat(String(invoice.grandTotal || 0)).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between text-xs text-slate-700 pt-1">
                <span>
                  Paid Amount ({invoice.paymentMethod || 'Cash'}):
                </span>
                <span className="font-bold text-emerald-700">
                  ৳{parseFloat(String(invoice.paidAmount || 0)).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between text-xs font-bold pt-1 border-t border-slate-200">
                <span>Remaining Balance Due:</span>
                <span
                  className={
                    parseFloat(String(invoice.dueAmount || 0)) > 0
                      ? 'text-rose-600 font-black text-sm'
                      : 'text-emerald-600'
                  }
                >
                  ৳{parseFloat(String(invoice.dueAmount || 0)).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Authorization & Signatures */}
          <div className="grid grid-cols-2 gap-6 pt-6 sm:pt-8 mt-4 sm:mt-6 border-t border-slate-200 text-center text-xs">
            <div>
              <div className="w-28 sm:w-36 mx-auto border-b border-slate-400 mb-1"></div>
              <p className="font-semibold text-slate-700">Medical Technologist / Cashier</p>
              <p className="text-[10px] text-slate-400">Netro Adhunik Eye Hospital Lab</p>
            </div>
            <div>
              <div className="w-28 sm:w-36 mx-auto border-b border-slate-400 mb-1"></div>
              <p className="font-semibold text-slate-700">Patient / Attendant Signature</p>
              <p className="text-[10px] text-slate-400">Verified & Received</p>
            </div>
          </div>

          {/* Disclaimer */}
          <p className="text-[9px] sm:text-[10px] text-center text-slate-400 pt-1">
            Please bring this receipt for collecting diagnostic test reports. For emergency inquiries or report status, contact +880 9610-000999.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DiagnosticSlipModal;
