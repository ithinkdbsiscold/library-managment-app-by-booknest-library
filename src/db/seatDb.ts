// ============================================
// BookNest — Seat Database Operations
// ============================================

import { type SQLiteDatabase } from 'expo-sqlite';
import { Seat } from '../types';

export async function getAllSeats(db: SQLiteDatabase): Promise<Seat[]> {
  return await db.getAllAsync<Seat>('SELECT * FROM seats ORDER BY LENGTH(seat_name) ASC, seat_name ASC');
}

export async function getActiveSeats(db: SQLiteDatabase): Promise<Seat[]> {
  return await db.getAllAsync<Seat>("SELECT * FROM seats WHERE status = 'active' ORDER BY LENGTH(seat_name) ASC, seat_name ASC");
}

export async function getSeatById(db: SQLiteDatabase, id: number): Promise<Seat | null> {
  return await db.getFirstAsync<Seat>('SELECT * FROM seats WHERE id = ?', [id]);
}

export async function searchSeats(db: SQLiteDatabase, query: string): Promise<Seat[]> {
  return await db.getAllAsync<Seat>(
    'SELECT * FROM seats WHERE seat_name LIKE ? ORDER BY LENGTH(seat_name) ASC, seat_name ASC',
    [`%${query}%`]
  );
}

export async function addSeat(db: SQLiteDatabase, seatName: string, status: string = 'active'): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO seats (seat_name, status) VALUES (?, ?)',
    [seatName, status]
  );
  return result.lastInsertRowId;
}

export async function addMultipleSeats(db: SQLiteDatabase, count: number, prefix: string = 'Seat'): Promise<void> {
  const existing = await db.getFirstAsync<{ max_num: number }>(
    "SELECT COUNT(*) as max_num FROM seats"
  );
  const startNum = (existing?.max_num || 0) + 1;

  for (let i = 0; i < count; i++) {
    const seatName = `${prefix} ${startNum + i}`;
    try {
      await db.runAsync('INSERT INTO seats (seat_name, status) VALUES (?, ?)', [seatName, 'active']);
    } catch (e) {
      // Duplicate seat name — skip
    }
  }
}

export async function updateSeat(db: SQLiteDatabase, id: number, seatName: string, status: string): Promise<void> {
  await db.runAsync(
    "UPDATE seats SET seat_name = ?, status = ?, updated_at = datetime('now','localtime') WHERE id = ?",
    [seatName, status, id]
  );
}

export async function updateSeatStatus(db: SQLiteDatabase, id: number, status: string): Promise<void> {
  await db.runAsync(
    "UPDATE seats SET status = ?, updated_at = datetime('now','localtime') WHERE id = ?",
    [status, id]
  );
}

export async function deleteSeat(db: SQLiteDatabase, id: number): Promise<void> {
  // Unassign students from this seat first
  await db.runAsync('UPDATE students SET seat_id = NULL WHERE seat_id = ?', [id]);
  await db.runAsync('DELETE FROM seats WHERE id = ?', [id]);
}

export async function getSeatCounts(db: SQLiteDatabase): Promise<{ total: number; active: number; maintenance: number; disabled: number }> {
  const result = await db.getFirstAsync<{ total: number; active: number; maintenance: number; disabled: number }>(
    `SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
      SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance,
      SUM(CASE WHEN status = 'disabled' THEN 1 ELSE 0 END) as disabled
    FROM seats`
  );
  return result || { total: 0, active: 0, maintenance: 0, disabled: 0 };
}

export async function syncTotalSeats(db: SQLiteDatabase, targetTotal: number): Promise<void> {
  const allSeats = await db.getAllAsync<Seat>('SELECT * FROM seats ORDER BY id ASC');
  const currentTotal = allSeats.length;

  if (targetTotal > currentTotal) {
    // Add missing seats
    const countToAdd = targetTotal - currentTotal;
    await addMultipleSeats(db, countToAdd);
  } else if (targetTotal < currentTotal) {
    // Remove extra seats from the end
    const countToRemove = currentTotal - targetTotal;
    const seatsToRemove = allSeats.slice(-countToRemove);
    for (const seat of seatsToRemove) {
      await deleteSeat(db, seat.id);
    }
  }
}
