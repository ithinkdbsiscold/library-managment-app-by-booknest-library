// ============================================
// BookNest — Payment Database Operations
// ============================================

import { type SQLiteDatabase } from 'expo-sqlite';
import { PaymentRecord } from '../types';

export async function addPaymentRecord(db: SQLiteDatabase, studentId: number, amount: number, notes: string = ''): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO payment_history (student_id, amount, notes) VALUES (?, ?, ?)',
    [studentId, amount, notes]
  );
  return result.lastInsertRowId;
}

export async function getPaymentHistory(db: SQLiteDatabase, studentId: number): Promise<PaymentRecord[]> {
  return await db.getAllAsync<PaymentRecord>(
    `SELECT ph.*, s.name as student_name, se.seat_name
     FROM payment_history ph
     JOIN students s ON ph.student_id = s.id
     LEFT JOIN seats se ON s.seat_id = se.id
     WHERE ph.student_id = ?
     ORDER BY ph.payment_date DESC`,
    [studentId]
  );
}

export async function getAllPaymentHistory(db: SQLiteDatabase): Promise<PaymentRecord[]> {
  return await db.getAllAsync<PaymentRecord>(
    `SELECT ph.*, s.name as student_name, se.seat_name
     FROM payment_history ph
     JOIN students s ON ph.student_id = s.id
     LEFT JOIN seats se ON s.seat_id = se.id
     ORDER BY ph.payment_date DESC`
  );
}

export async function getTotalRevenue(db: SQLiteDatabase): Promise<number> {
  const result = await db.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(amount), 0) as total FROM payment_history'
  );
  return result?.total || 0;
}

export async function getRevenueByMonth(db: SQLiteDatabase): Promise<{ month: string; total: number }[]> {
  return await db.getAllAsync<{ month: string; total: number }>(
    `SELECT strftime('%Y-%m', payment_date) as month, SUM(amount) as total
     FROM payment_history
     GROUP BY strftime('%Y-%m', payment_date)
     ORDER BY month DESC
     LIMIT 12`
  );
}
