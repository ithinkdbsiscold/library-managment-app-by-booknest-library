// ============================================
// BookNest — Settings Database Operations
// ============================================

import { type SQLiteDatabase } from 'expo-sqlite';
import { Settings } from '../types';

export async function getSettings(db: SQLiteDatabase): Promise<Settings | null> {
  return await db.getFirstAsync<Settings>('SELECT * FROM settings WHERE id = 1');
}

export async function saveSettings(db: SQLiteDatabase, settings: Partial<Settings>): Promise<void> {
  const existing = await getSettings(db);
  if (existing) {
    const fields: string[] = [];
    const values: any[] = [];
    Object.entries(settings).forEach(([key, value]) => {
      if (key !== 'id' && key !== 'created_at') {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    });
    fields.push("updated_at = datetime('now','localtime')");
    values.push(1);
    await db.runAsync(`UPDATE settings SET ${fields.join(', ')} WHERE id = ?`, values);
  } else {
    await db.runAsync(
      `INSERT INTO settings (id, library_name, total_seats, buffer_time, expiry_warning_days, notification_time, theme)
       VALUES (1, ?, ?, ?, ?, ?, ?)`,
      [
        settings.library_name || 'BookNest',
        settings.total_seats || 50,
        settings.buffer_time || 60,
        settings.expiry_warning_days || 7,
        settings.notification_time || '09:00',
        settings.theme || 'light',
      ]
    );
  }
}
