import type { InpatientAdmission } from '../store/api/admissionApi';
import type { DiagnosticInvoice } from '../store/api/diagnosticInvoiceApi';
import type { DoctorSerial } from '../store/api/serialApi';
import { barcodeSvg } from './barcode';
import { printHtmlInHiddenIframe } from './directPrint';

/**
 * 80mm thermal roll receipt printable width (matches Rongta RP335 / Pharmacy POS).
 * Leaving `@page { margin: 0; }` without a fixed page size prevents Chrome from
 * shrinking the receipt onto an A4 sheet with a large blank top margin.
 */
export const HOSPITAL_RECEIPT_PAPER_MM = 80;
export const HOSPITAL_RECEIPT_WIDTH_MM = 72;

const HOSPITAL_NAME = 'Netro Adhunik Eye Hospital';
const HOSPITAL_NAME_BN = 'নেত্র আধুনিক চক্ষু হাসপাতাল';
const HOSPITAL_ADDRESS = 'House 42, Road 11, Banani, Dhaka-1213, Bangladesh';
const HOSPITAL_HOTLINE = '+880 9610-000999';

const esc = (v?: string | number | null) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  );

const num = (v: unknown) => {
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
};

const tk = (v: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const pctLabel = (disc: number, base: number) => {
  if (disc <= 0.004 || base <= 0.004) return '';
  const pct = Math.round((disc / base) * 1000) / 10;
  return pct > 0 && pct <= 100 ? ` (${Number.isInteger(pct) ? pct : pct.toFixed(1)}%)` : '';
};

const row = (label: string, value: string, cls = '') =>
  `<tr class="${cls}"><td>${label}</td><td class="r">${value}</td></tr>`;

const logoSrc = () => esc(new URL('/logo.png', window.location.origin).href);

const baseStyles = (extra = '') => `
  @page { margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #fff; }
  body {
    width: 100%;
    max-width: ${HOSPITAL_RECEIPT_WIDTH_MM}mm;
    margin: 0 auto;
    padding: 2mm 0 4mm;
    color: #000;
    font-family: 'Segoe UI', Arial, 'Nirmala UI', 'Noto Sans Bengali', Vrinda, sans-serif;
    font-size: 11.5px;
    line-height: 1.32;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .num { font-family: 'Consolas', 'Courier New', 'Nirmala UI', 'Noto Sans Bengali', monospace; }
  .center { text-align: center; }
  .logo {
    width: 44px; height: 44px; object-fit: contain;
    filter: grayscale(1) contrast(1.35);
    display: block; margin: 0 auto 3px;
  }
  .hospital {
    font-size: 14px; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.02em; line-height: 1.22; overflow-wrap: anywhere;
  }
  .hospital-bn { font-size: 11px; font-weight: 700; margin-top: 1px; }
  .sub { font-size: 10px; line-height: 1.3; overflow-wrap: anywhere; }
  .tag {
    display: inline-block; margin: 5px 0 4px; padding: 2px 9px;
    background: #000; color: #fff; font-weight: 800;
    letter-spacing: 0.14em; font-size: 10.5px; border-radius: 2px;
  }
  .dash { border-top: 1px dashed #000; margin: 5px 0; }
  .double { border-top: 3px double #000; margin: 5px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 1px 0; vertical-align: top; }
  tr, .center, .box, .stamp-wrap { break-inside: avoid; }
  .r { text-align: right; white-space: nowrap; }
  .b { font-weight: 700; }
  .info td { font-size: 10.5px; padding: 0.6px 0; }
  .info td:first-child { white-space: nowrap; padding-right: 6px; width: 1%; }
  .info td:last-child { text-align: right; font-weight: 700; overflow-wrap: anywhere; }
  .head td {
    font-weight: 800; font-size: 9.5px; text-transform: uppercase;
    border-bottom: 1px solid #000; padding-bottom: 2px;
  }
  .item-name td { font-weight: 700; padding-top: 4px; font-size: 11px; overflow-wrap: anywhere; }
  .item-sub td { font-size: 9.5px; padding-bottom: 1px; }
  .item-line td { font-size: 10.5px; }
  .item-line td.r, .totals td.r {
    font-family: 'Consolas', 'Courier New', 'Nirmala UI', 'Noto Sans Bengali', monospace;
    font-weight: 600;
  }
  .totals td { font-size: 11px; padding: 1px 0; }
  .grand td { font-size: 15px; font-weight: 900; padding: 2px 0; }
  .grand td.r { font-family: 'Consolas', 'Courier New', monospace; }
  .due td { font-weight: 900; font-size: 12.5px; }
  .note { font-size: 9.5px; font-style: italic; padding: 1px 0 3px; overflow-wrap: anywhere; }
  .box {
    border: 1px solid #000; padding: 4px 6px; margin: 4px 0;
    font-size: 10px; line-height: 1.35; overflow-wrap: anywhere;
  }
  .stamp {
    display: inline-block; border: 2px solid #000; padding: 1px 10px; margin-top: 4px;
    font-weight: 900; letter-spacing: 0.14em; font-size: 11.5px;
  }
  .sigs {
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
    margin-top: 14px; text-align: center; font-size: 9px;
  }
  .sig-line { border-top: 1px solid #000; padding-top: 2px; font-weight: 700; }
  .small { font-size: 9.5px; line-height: 1.3; }
  .thanks { font-weight: 800; font-size: 11.5px; margin-top: 4px; }
  ${extra}
`;

export const printAdmissionReceipt80mm = (admission: InpatientAdmission) => {
  if (!admission) return;

  const extraCharges = Array.isArray(admission.extraCharges) ? admission.extraCharges : [];
  const when = admission.admissionDate ? new Date(admission.admissionDate) : new Date();
  const date = when.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = when.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const subtotal = num(admission.subtotal);
  const rawDiscount = num(admission.discountAmount);
  const grandTotal = num(admission.grandTotal);
  const advance = num(admission.advancePayment);
  const due = num(admission.dueAmount);
  const admFee = num(admission.admissionFee);
  const roomCharge = num(admission.roomCharge || admission.perDayCharge);
  const opCharge = num(admission.operationCharge);
  const grossSubtotal = Math.max(
    subtotal,
    admFee + roomCharge + opCharge + extraCharges.reduce((s, c) => s + num(c.value), 0)
  );
  const discount = rawDiscount > 0.004 ? rawDiscount : Math.max(0, grossSubtotal - grandTotal);

  const chargeRows: string[] = [
    row('Admission Fee', tk(admFee), 'item-line'),
    row('Room Charge (Day 1)', tk(roomCharge), 'item-line'),
  ];
  if (opCharge > 0) {
    chargeRows.push(
      `<tr class="item-name"><td colspan="2">Procedure: ${esc(admission.operationName || 'Surgery')}</td></tr>` +
        row('Fee', tk(opCharge), 'item-line')
    );
  }
  extraCharges.forEach((c) => {
    chargeRows.push(
      row(`${esc(c.key)}${c.unit ? ` <span class="small">(${esc(c.unit)})</span>` : ''}`, tk(num(c.value)), 'item-line')
    );
  });

  const statusLabel = due > 0.004 ? (advance > 0.004 ? 'PARTLY PAID' : 'DUE') : 'PAID';

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Admission Slip ${esc(admission.admissionNo)}</title>
<style>${baseStyles()}</style>
</head>
<body>
  <div class="center">
    <img class="logo" src="${logoSrc()}" alt="" />
    <div class="hospital">${HOSPITAL_NAME}</div>
    <div class="hospital-bn">${HOSPITAL_NAME_BN}</div>
    <div class="sub">${HOSPITAL_ADDRESS}</div>
    <div class="sub">Hotline: ${HOSPITAL_HOTLINE} · IPD Desk: Ext. 402</div>
    <div class="tag">ADMISSION SLIP</div>
  </div>

  <table class="info">
    ${row('Admission No', `<span class="num">${esc(admission.admissionNo)}</span>`)}
    ${row('Date', `${esc(date)}, ${esc(time)}`)}
    ${row('Status', esc(admission.status || 'Admitted'))}
  </table>

  <div class="dash"></div>

  <table class="info">
    ${row('Patient ID', `<span class="num">${esc(admission.patientUniqueId || 'N/A')}</span>`)}
    ${row('Patient', esc(admission.patientName))}
    ${row('Age / Gender', `${esc(admission.patientAge || 'N/A')} / ${esc(admission.patientGender || 'N/A')}`)}
    ${admission.patientPhone ? row('Phone', `<span class="num">${esc(admission.patientPhone)}</span>`) : ''}
    ${admission.guardianName ? row('Guardian', `${esc(admission.guardianName)}${admission.guardianRelation ? ` (${esc(admission.guardianRelation)})` : ''}`) : ''}
    ${row('Room', `Room ${esc(admission.roomNumber || 'N/A')}${admission.roomName ? ` (${esc(admission.roomName)})` : ''}`)}
    ${row('Bed', esc(admission.bedNumber || 'Bed 1'))}
    ${row('Per-Day Rate', `৳${tk(num(admission.perDayCharge))}/d`)}
    ${admission.doctorName ? row('Doctor', esc(admission.doctorName)) : ''}
    ${admission.department ? row('Dept.', esc(admission.department)) : ''}
  </table>

  ${
    admission.operationName || admission.diagnosis
      ? `<div class="box">
          ${admission.operationName ? `<div><b>Procedure:</b> ${esc(admission.operationName)}</div>` : ''}
          ${admission.diagnosis ? `<div><b>Diagnosis:</b> ${esc(admission.diagnosis)}</div>` : ''}
        </div>`
      : ''
  }

  <div class="dash"></div>

  <table>
    <tr class="head"><td>Charge Description</td><td class="r">Amount</td></tr>
    ${chargeRows.join('')}
  </table>

  <div class="dash"></div>

  <table class="totals">
    ${row('Subtotal', tk(grossSubtotal))}
    ${discount > 0.004 ? row(`Discount${pctLabel(discount, grossSubtotal)}`, `-${tk(discount)}`, 'b') : ''}
  </table>

  <div class="double"></div>
  <table>${row('NET TOTAL', `৳${tk(grandTotal)}`, 'grand')}</table>
  <div class="double"></div>

  <table class="totals">
    ${row(`Advance (${esc(admission.paymentMethod || 'Cash')})`, tk(advance))}
    ${due > 0.004 ? row('DUE (বাকি)', tk(due), 'due') : row('Balance Due', '0.00')}
  </table>

  <div class="center stamp-wrap">
    <div class="stamp">${statusLabel}</div>
  </div>

  <div class="sigs">
    <div class="sig-line">Cashier / IPD</div>
    <div class="sig-line">Patient / Guardian</div>
  </div>

  <div class="dash"></div>
  <div class="center">
    <div class="small">Keep this slip for tests, consultations & discharge settlement.</div>
  </div>
</body>
</html>`;

  printHtmlInHiddenIframe(html);
};

export const printDiagnosticReceipt80mm = (invoice: DiagnosticInvoice) => {
  if (!invoice) return;

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const when = invoice.createdAt ? new Date(invoice.createdAt) : new Date();
  const date = when.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = when.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const subtotal = num(invoice.subtotal);
  const rawDiscount = num(invoice.discountAmount);
  const grandTotal = num(invoice.grandTotal);
  const paid = num(invoice.paidAmount);
  const due = num(invoice.dueAmount);
  const grossFromItems = items.reduce(
    (sum, t) => sum + num(t.price) * (parseInt(String(t.quantity || 1), 10) || 1),
    0
  );
  const itemDiscTotal = items.reduce((sum, t) => sum + num(t.discountAmount), 0);
  const grossSubtotal = Math.max(subtotal, grossFromItems);
  const totalDiscount = rawDiscount > 0.004 ? rawDiscount : Math.max(0, grossSubtotal - grandTotal);
  const afterItemDisc = Math.max(0, grossSubtotal - itemDiscTotal);
  const billDiscount = Math.max(0, Number((totalDiscount - itemDiscTotal).toFixed(2)));

  const itemRows = items
    .map((t, idx) => {
      const rate = num(t.price);
      const qty = parseInt(String(t.quantity || 1), 10) || 1;
      const itemDisc = num(t.discountAmount);
      const itemTotal = num(t.finalAmount ?? rate * qty - itemDisc);
      const meta = [
        t.roomNumber ? `Room ${esc(t.roomNumber)}` : '',
        t.deliveryDate ? `Due: ${esc(t.deliveryDate)}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return `
        <tr class="item-name"><td colspan="4">${idx + 1}. ${esc(t.testName)}</td></tr>
        ${meta ? `<tr class="item-sub"><td colspan="4">${meta}</td></tr>` : ''}
        <tr class="item-line">
          <td>${esc(t.category || 'Lab')}</td>
          <td class="r">${qty}</td>
          <td class="r">${tk(rate)}</td>
          <td class="r b">${tk(itemTotal)}</td>
        </tr>
        ${itemDisc > 0.004 ? `<tr class="item-sub"><td colspan="3" style="font-style:italic">less discount</td><td class="r">-${tk(itemDisc)}</td></tr>` : ''}`;
    })
    .join('');

  const statusLabel = due > 0.004 ? (paid > 0.004 ? 'PARTLY PAID' : 'DUE') : 'PAID';

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Diagnostic Slip ${esc(invoice.invoiceNo)}</title>
<style>${baseStyles()}</style>
</head>
<body>
  <div class="center">
    <img class="logo" src="${logoSrc()}" alt="" />
    <div class="hospital">${HOSPITAL_NAME}</div>
    <div class="hospital-bn">${HOSPITAL_NAME_BN}</div>
    <div class="sub">${HOSPITAL_ADDRESS}</div>
    <div class="sub">Diagnostics Hotline: ${HOSPITAL_HOTLINE} · Lab: Ext. 302</div>
    <div class="tag">DIAGNOSTIC SLIP</div>
  </div>

  <table class="info">
    ${row('Invoice No', `<span class="num">${esc(invoice.invoiceNo)}</span>`)}
    ${row('Date', `${esc(date)}, ${esc(time)}`)}
    ${row('Sample', esc(invoice.sampleStatus || 'Collected'))}
  </table>

  <div class="dash"></div>

  <table class="info">
    ${row('Patient ID', `<span class="num">${esc(invoice.patientUniqueId || 'N/A')}</span>`)}
    ${row('Patient', esc(invoice.patientName))}
    ${row('Age / Gender', `${esc(invoice.patientAge ? `${invoice.patientAge} yrs` : 'N/A')} / ${esc(invoice.patientGender || 'N/A')}`)}
    ${invoice.patientPhone ? row('Phone', `<span class="num">${esc(invoice.patientPhone)}</span>`) : ''}
    ${row('Ref. Doctor', esc(invoice.doctorName || 'Medical Officer'))}
    ${row('Report Due', esc(invoice.deliveryDate || 'Tomorrow'))}
  </table>

  <div class="dash"></div>

  <table>
    <tr class="head"><td>Test</td><td class="r">Qty</td><td class="r">Rate</td><td class="r">Total</td></tr>
    ${itemRows}
  </table>

  <div class="dash"></div>

  <table class="totals">
    ${row(`Subtotal <span class="small">(${items.length} test${items.length === 1 ? '' : 's'})</span>`, tk(grossSubtotal))}
    ${itemDiscTotal > 0.004 ? row(`Item Discount${pctLabel(itemDiscTotal, grossSubtotal)}`, `-${tk(itemDiscTotal)}`) : ''}
    ${billDiscount > 0.004 ? row(`Discount${pctLabel(billDiscount, afterItemDisc)}`, `-${tk(billDiscount)}`) : ''}
    ${itemDiscTotal > 0.004 && billDiscount > 0.004 ? row(`Total Discount${pctLabel(totalDiscount, grossSubtotal)}`, `-${tk(totalDiscount)}`, 'b') : ''}
  </table>

  <div class="double"></div>
  <table>${row('NET TOTAL', `৳${tk(grandTotal)}`, 'grand')}</table>
  <div class="double"></div>

  <table class="totals">
    ${row(`Paid (${esc(invoice.paymentMethod || 'Cash')})`, tk(paid))}
    ${due > 0.004 ? row('DUE (বাকি)', tk(due), 'due') : row('Balance Due', '0.00')}
  </table>

  <div class="center stamp-wrap">
    <div class="stamp">${statusLabel}</div>
  </div>

  <div class="sigs">
    <div class="sig-line">Lab / Cashier</div>
    <div class="sig-line">Patient / Attendant</div>
  </div>

  <div class="dash"></div>
  <div class="center">
    <div class="thanks">Bring this slip to collect reports.</div>
    <div class="small">Inquiry Hotline: ${HOSPITAL_HOTLINE}</div>
  </div>
</body>
</html>`;

  printHtmlInHiddenIframe(html);
};

export const printDoctorSerialReceipt80mm = (serial: DoctorSerial) => {
  if (!serial) return;

  const when = serial.appointmentDate ? new Date(serial.appointmentDate) : new Date();
  const date = when.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const fee = num(serial.consultationFee);
  const discount = num(serial.discount);
  const paid = num(serial.paidAmount);
  const due = num(serial.dueAmount);
  const totalPayable = Math.max(0, fee - discount);
  const statusLabel = (serial.paymentStatus || (due > 0 ? (paid > 0 ? 'Partial' : 'Unpaid') : 'Paid')).toUpperCase();

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Doctor Serial Token ${esc(serial.tokenNo)}</title>
<style>${baseStyles(`
  .token-banner {
    border: 2px solid #000; padding: 6px 8px; margin: 5px 0;
    text-align: center;
  }
  .token-title { font-size: 9.5px; font-weight: 800; letter-spacing: 0.16em; }
  .token-num { font-size: 26px; font-weight: 900; line-height: 1.1; margin: 2px 0; letter-spacing: 0.04em; }
  .token-meta { font-size: 10px; font-weight: 700; }
  .barcode-wrap { text-align: center; margin: 5px 0; }
  .barcode-wrap svg { max-width: 100%; height: auto; }
  .doc-name { font-size: 12.5px; font-weight: 900; overflow-wrap: anywhere; }
  .bn-note { font-size: 9.5px; line-height: 1.4; border-top: 1px dashed #000; margin-top: 6px; padding-top: 5px; text-align: left; }
`)}</style>
</head>
<body>
  <div class="center">
    <img class="logo" src="${logoSrc()}" alt="" />
    <div class="hospital">${HOSPITAL_NAME}</div>
    <div class="hospital-bn">${HOSPITAL_NAME_BN}</div>
    <div class="sub">${HOSPITAL_ADDRESS}</div>
    <div class="sub">Hotline: ${esc(serial.doctorSerialContact || HOSPITAL_HOTLINE)}</div>
  </div>

  <div class="token-banner">
    <div class="token-title">DOCTOR SERIAL TOKEN</div>
    <div class="token-num">SERIAL #${String(serial.serialNumber).padStart(2, '0')}</div>
    <div class="token-meta num">${esc(serial.tokenNo)} · ${esc(date)}</div>
    <div class="token-meta">Est. Time: ${esc(serial.estimatedTime)}</div>
  </div>

  <div class="barcode-wrap">
    ${barcodeSvg(serial.tokenNo, { height: 42, moduleWidth: 1.3 })}
    <div class="small">Scan at reception, chamber, lab or pharmacy</div>
  </div>

  <div class="dash"></div>

  <div class="center" style="margin: 3px 0;">
    <div class="doc-name">${esc(serial.doctorName)}</div>
    <div class="sub">${esc(serial.doctorDepartment)}</div>
    <div class="sub b">Chamber: ${esc(serial.doctorRoomNumber)}</div>
  </div>

  <div class="dash"></div>

  <table class="info">
    ${row('Patient', esc(serial.patientName))}
    ${row('Mobile', `<span class="num">${esc(serial.patientPhone)}</span>`)}
    ${row('Patient ID', `<span class="num">${esc(serial.patientId || 'N/A')}</span>`)}
    ${row('Age / Gender', `${esc(serial.patientAge ? `${serial.patientAge} yrs` : 'N/A')}, ${esc(serial.patientGender || 'N/A')}`)}
    ${row('Visit Type', esc(serial.visitType || 'New'))}
    ${serial.symptoms ? row('Complaints', esc(serial.symptoms)) : ''}
  </table>

  <div class="dash"></div>

  <table class="totals">
    ${row('Consultation Fee', tk(fee))}
    ${discount > 0.004 ? row(`Discount${pctLabel(discount, fee)}`, `-${tk(discount)}`, 'b') : ''}
  </table>
  <div class="double"></div>
  <table>${row('PAYABLE', `৳${tk(totalPayable)}`, 'grand')}</table>
  <div class="double"></div>
  <table class="totals">
    ${row(`Paid (${esc(serial.paymentMethod || 'Cash')})`, tk(paid))}
    ${due > 0.004 ? row('DUE (বাকি)', tk(due), 'due') : row('Balance Due', '0.00')}
  </table>

  <div class="center stamp-wrap">
    <div class="stamp">${esc(statusLabel)}</div>
  </div>

  <div class="bn-note">
    <b>নির্দেশনাবলী:</b><br />
    ১. সম্ভাব্য সময়ের ১৫ মিনিট পূর্বে চেম্বার <b>${esc(serial.doctorRoomNumber)}</b> এর সামনে উপস্থিত থাকুন।<br />
    ২. সিরিয়াল ঘোষণার সাথে সাথে টোকেনটি সহকারীকে দেখান।<br />
    ৩. পূর্ববর্তী প্রেসক্রিপশন ও রিপোর্ট সাথে রাখুন।
  </div>

  <div class="dash"></div>
  <div class="center small">
    Printed: ${esc(new Date().toLocaleString('en-GB'))}
  </div>
</body>
</html>`;

  printHtmlInHiddenIframe(html);
};
