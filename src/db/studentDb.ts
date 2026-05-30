// ============================================
// BookNest — Student Database Operations
// ============================================

import { type SQLiteDatabase } from 'expo-sqlite';
import { Student } from '../types';

export async function getAllStudents(db: SQLiteDatabase): Promise<Student[]> {
  return await db.getAllAsync<Student>(
    `SELECT s.*, se.seat_name 
     FROM students s 
     LEFT JOIN seats se ON s.seat_id = se.id 
     WHERE s.is_active = 1
     ORDER BY s.name ASC`
  );
}

export async function getStudentById(db: SQLiteDatabase, id: number): Promise<Student | null> {
  return await db.getFirstAsync<Student>(
    `SELECT s.*, se.seat_name 
     FROM students s 
     LEFT JOIN seats se ON s.seat_id = se.id 
     WHERE s.id = ?`,
    [id]
  );
}

export async function searchStudents(db: SQLiteDatabase, query: string): Promise<Student[]> {
  return await db.getAllAsync<Student>(
    `SELECT s.*, se.seat_name 
     FROM students s 
     LEFT JOIN seats se ON s.seat_id = se.id 
     WHERE s.is_active = 1 AND (s.name LIKE ? OR s.phone LIKE ? OR se.seat_name LIKE ?)
     ORDER BY s.name ASC`,
    [`%${query}%`, `%${query}%`, `%${query}%`]
  );
}

export async function addStudent(db: SQLiteDatabase, student: {
  name: string;
  phone: string;
  admission_date: string;
  subscription_days: number;
  expiry_date: string;
  seat_id: number | null;
  locker_number: string;
  fee_amount: number;
  amount_paid: number;
  due_amount: number;
  payment_status: string;
  start_time: string;
  hours_booked: number;
  end_time: string;
  notes: string;
}): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO students (name, phone, admission_date, subscription_days, expiry_date, seat_id, locker_number, fee_amount, amount_paid, due_amount, payment_status, start_time, hours_booked, end_time, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      student.name, student.phone, student.admission_date, student.subscription_days,
      student.expiry_date, student.seat_id, student.locker_number,
      student.fee_amount, student.amount_paid, student.due_amount, student.payment_status,
      student.start_time, student.hours_booked, student.end_time, student.notes,
    ]
  );
  return result.lastInsertRowId;
}

export async function updateStudent(db: SQLiteDatabase, id: number, student: {
  name: string;
  phone: string;
  admission_date: string;
  subscription_days: number;
  expiry_date: string;
  seat_id: number | null;
  locker_number: string;
  fee_amount: number;
  amount_paid: number;
  due_amount: number;
  payment_status: string;
  start_time: string;
  hours_booked: number;
  end_time: string;
  notes: string;
}): Promise<void> {
  await db.runAsync(
    `UPDATE students SET 
      name = ?, phone = ?, admission_date = ?, subscription_days = ?, expiry_date = ?,
      seat_id = ?, locker_number = ?, fee_amount = ?, amount_paid = ?, due_amount = ?,
      payment_status = ?, start_time = ?, hours_booked = ?, end_time = ?, notes = ?,
      updated_at = datetime('now','localtime')
     WHERE id = ?`,
    [
      student.name, student.phone, student.admission_date, student.subscription_days,
      student.expiry_date, student.seat_id, student.locker_number,
      student.fee_amount, student.amount_paid, student.due_amount, student.payment_status,
      student.start_time, student.hours_booked, student.end_time, student.notes, id,
    ]
  );
}

export async function deleteStudent(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('UPDATE students SET is_active = 0 WHERE id = ?', [id]);
}

export async function renewMembership(db: SQLiteDatabase, id: number, extraDays: number): Promise<void> {
  const student = await getStudentById(db, id);
  if (!student) return;

  const currentExpiry = new Date(student.expiry_date);
  const now = new Date();
  const baseDate = currentExpiry > now ? currentExpiry : now;
  baseDate.setDate(baseDate.getDate() + extraDays);
  const newExpiry = baseDate.toISOString().split('T')[0];
  const newSubDays = student.subscription_days + extraDays;

  await db.runAsync(
    "UPDATE students SET expiry_date = ?, subscription_days = ?, updated_at = datetime('now','localtime') WHERE id = ?",
    [newExpiry, newSubDays, id]
  );
}

export async function getExpiringStudents(db: SQLiteDatabase, warningDays: number): Promise<Student[]> {
  const today = new Date().toISOString().split('T')[0];
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + warningDays);
  const futureDateStr = futureDate.toISOString().split('T')[0];

  return await db.getAllAsync<Student>(
    `SELECT s.*, se.seat_name 
     FROM students s 
     LEFT JOIN seats se ON s.seat_id = se.id 
     WHERE s.is_active = 1 AND s.expiry_date >= ? AND s.expiry_date <= ?
     ORDER BY s.expiry_date ASC`,
    [today, futureDateStr]
  );
}

export async function getExpiredStudents(db: SQLiteDatabase): Promise<Student[]> {
  const today = new Date().toISOString().split('T')[0];
  return await db.getAllAsync<Student>(
    `SELECT s.*, se.seat_name 
     FROM students s 
     LEFT JOIN seats se ON s.seat_id = se.id 
     WHERE s.is_active = 1 AND s.expiry_date < ?
     ORDER BY s.expiry_date DESC`,
    [today]
  );
}

export async function getExpiringTomorrow(db: SQLiteDatabase): Promise<Student[]> {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  return await db.getAllAsync<Student>(
    `SELECT s.*, se.seat_name 
     FROM students s 
     LEFT JOIN seats se ON s.seat_id = se.id 
     WHERE s.is_active = 1 AND s.expiry_date = ?
     ORDER BY s.name ASC`,
    [tomorrowStr]
  );
}

export async function getPendingPaymentStudents(db: SQLiteDatabase): Promise<Student[]> {
  return await db.getAllAsync<Student>(
    `SELECT s.*, se.seat_name 
     FROM students s 
     LEFT JOIN seats se ON s.seat_id = se.id 
     WHERE s.is_active = 1 AND s.payment_status != 'paid' AND s.due_amount > 0
     ORDER BY s.due_amount DESC`
  );
}

export async function updatePayment(db: SQLiteDatabase, id: number, amountPaid: number): Promise<void> {
  const student = await getStudentById(db, id);
  if (!student) return;

  const newAmountPaid = student.amount_paid + amountPaid;
  const newDue = Math.max(0, student.fee_amount - newAmountPaid);
  let newStatus: string = 'pending';
  if (newDue <= 0) {
    newStatus = 'paid';
  } else if (newAmountPaid > 0) {
    newStatus = 'partially_paid';
  }

  await db.runAsync(
    "UPDATE students SET amount_paid = ?, due_amount = ?, payment_status = ?, updated_at = datetime('now','localtime') WHERE id = ?",
    [newAmountPaid, newDue, newStatus, id]
  );
}

// Dashboard queries
export async function getDashboardStats(db: SQLiteDatabase, warningDays: number): Promise<{
  activeStudents: number;
  expiringSoon: number;
  expiredMemberships: number;
  pendingPayments: number;
  totalOutstanding: number;
}> {
  const today = new Date().toISOString().split('T')[0];
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + warningDays);
  const futureDateStr = futureDate.toISOString().split('T')[0];

  const stats = await db.getFirstAsync<{
    activeStudents: number;
    expiringSoon: number;
    expiredMemberships: number;
    pendingPayments: number;
    totalOutstanding: number;
  }>(`
    SELECT
      SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as activeStudents,
      SUM(CASE WHEN is_active = 1 AND expiry_date >= '${today}' AND expiry_date <= '${futureDateStr}' THEN 1 ELSE 0 END) as expiringSoon,
      SUM(CASE WHEN is_active = 1 AND expiry_date < '${today}' THEN 1 ELSE 0 END) as expiredMemberships,
      SUM(CASE WHEN is_active = 1 AND payment_status != 'paid' AND due_amount > 0 THEN 1 ELSE 0 END) as pendingPayments,
      COALESCE(SUM(CASE WHEN is_active = 1 THEN due_amount ELSE 0 END), 0) as totalOutstanding
    FROM students
  `);

  return stats || { activeStudents: 0, expiringSoon: 0, expiredMemberships: 0, pendingPayments: 0, totalOutstanding: 0 };
}
