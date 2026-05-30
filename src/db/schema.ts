// ============================================
// BookNest Library Manager — Database Schema
// ============================================

import { type SQLiteDatabase } from 'expo-sqlite';

export async function migrateDb(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      library_name TEXT NOT NULL DEFAULT 'BookNest',
      total_seats INTEGER NOT NULL DEFAULT 50,
      buffer_time INTEGER NOT NULL DEFAULT 60,
      expiry_warning_days INTEGER NOT NULL DEFAULT 7,
      notification_time TEXT NOT NULL DEFAULT '09:00',
      theme TEXT NOT NULL DEFAULT 'light',
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS seats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seat_name TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','maintenance','disabled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      admission_date TEXT NOT NULL,
      subscription_days INTEGER NOT NULL,
      expiry_date TEXT NOT NULL,
      seat_id INTEGER,
      locker_number TEXT DEFAULT '',
      fee_amount REAL NOT NULL DEFAULT 0,
      amount_paid REAL NOT NULL DEFAULT 0,
      due_amount REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK(payment_status IN ('paid','partially_paid','pending')),
      start_time TEXT DEFAULT '',
      hours_booked REAL NOT NULL DEFAULT 0,
      end_time TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (seat_id) REFERENCES seats(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payment_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      notes TEXT DEFAULT '',
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_students_seat ON students(seat_id);
    CREATE INDEX IF NOT EXISTS idx_students_expiry ON students(expiry_date);
    CREATE INDEX IF NOT EXISTS idx_students_active ON students(is_active);
    CREATE INDEX IF NOT EXISTS idx_payment_history_student ON payment_history(student_id);
  `);
}
