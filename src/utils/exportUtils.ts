// ============================================
// BookNest — Export Utility Functions
// ============================================

import { Paths, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Student, Seat, PaymentRecord } from '../types';
import { formatDate } from './dateUtils';
import { formatTime12h } from './timeUtils';
import { formatCurrency, getPaymentStatusLabel } from './formatUtils';

/**
 * Export data as CSV and share
 */
export async function exportCSV(data: any[], filename: string, headers: string[]): Promise<void> {
  let csv = headers.join(',') + '\n';
  data.forEach((row) => {
    const values = headers.map((header) => {
      const key = header.toLowerCase().replace(/ /g, '_');
      let val = String(row[key] ?? '').replace(/"/g, '""');
      if (val.includes(',') || val.includes('"')) val = `"${val}"`;
      return val;
    });
    csv += values.join(',') + '\n';
  });

  const file = new File(Paths.cache, `${filename}.csv`);
  file.write(csv);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: `Export ${filename}` });
  }
}

/**
 * Export student data as CSV
 */
export async function exportStudentsCSV(students: Student[]): Promise<void> {
  const data = students.map((s) => ({
    name: s.name, phone: s.phone, seat_name: s.seat_name || 'Unassigned',
    admission_date: formatDate(s.admission_date), expiry_date: formatDate(s.expiry_date),
    fee_amount: s.fee_amount, amount_paid: s.amount_paid, due_amount: s.due_amount,
    payment_status: getPaymentStatusLabel(s.payment_status),
    start_time: formatTime12h(s.start_time), hours_booked: s.hours_booked,
    locker_number: s.locker_number, notes: s.notes,
  }));
  await exportCSV(data, 'BookNest_Students', [
    'Name', 'Phone', 'Seat_Name', 'Admission_Date', 'Expiry_Date',
    'Fee_Amount', 'Amount_Paid', 'Due_Amount', 'Payment_Status',
    'Start_Time', 'Hours_Booked', 'Locker_Number', 'Notes',
  ]);
}

/**
 * Export as PDF using HTML template
 */
export async function exportPDF(title: string, htmlContent: string): Promise<void> {
  const html = `<html><head><style>
    body { font-family: 'Helvetica', sans-serif; padding: 20px; color: #1A1A2E; }
    h1 { color: #1A3A6B; border-bottom: 2px solid #1A3A6B; padding-bottom: 10px; }
    h2 { color: #2D5AA0; margin-top: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th { background: #1A3A6B; color: white; padding: 8px 10px; text-align: left; font-size: 12px; }
    td { padding: 6px 10px; border-bottom: 1px solid #E5E7EB; font-size: 11px; }
    tr:nth-child(even) { background: #F5F7FA; }
    .header { text-align: center; margin-bottom: 20px; }
    .meta { color: #6B7280; font-size: 12px; margin-top: 5px; }
    .footer { margin-top: 30px; text-align: center; color: #9CA3AF; font-size: 10px; }
    p { margin: 8px 0; }
  </style></head><body>
    <div class="header"><h1>${title}</h1><p class="meta">Generated on ${formatDate(new Date().toISOString())}</p></div>
    ${htmlContent}
    <div class="footer">BookNest Library Manager</div>
  </body></html>`;

  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Export ${title}` });
  }
}

/**
 * Export JSON backup
 */
export async function exportJSONBackup(students: Student[], seats: Seat[], payments: PaymentRecord[]): Promise<void> {
  const backup = { version: 1, exported_at: new Date().toISOString(), students, seats, payments };
  const json = JSON.stringify(backup, null, 2);
  const file = new File(Paths.cache, 'BookNest_Backup.json');
  file.write(json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'BookNest Backup' });
  }
}
