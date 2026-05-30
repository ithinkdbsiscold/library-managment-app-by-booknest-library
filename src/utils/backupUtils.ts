// ============================================
// BookNest — Backup Utility Functions
// ============================================

import { Paths, File, Directory } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const DB_NAME = 'booknest.db';

/**
 * Get the path to the SQLite database file
 */
export function getDbPath(): string {
  const dbDir = new Directory(Paths.document, 'SQLite');
  const dbFile = new File(dbDir, DB_NAME);
  return dbFile.uri;
}

/**
 * Export SQLite database file
 */
export async function exportDatabaseFile(): Promise<void> {
  const dbDir = new Directory(Paths.document, 'SQLite');
  const dbFile = new File(dbDir, DB_NAME);

  if (!dbFile.exists) {
    throw new Error('Database file not found');
  }

  // Copy to cache for sharing
  const backupFile = new File(Paths.cache, `BookNest_DB_Backup_${Date.now()}.db`);
  await dbFile.copy(backupFile);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(backupFile.uri, {
      mimeType: 'application/x-sqlite3',
      dialogTitle: 'BookNest Database Backup',
    });
  }
}

/**
 * Import and restore database from a backup file URI
 */
export async function restoreDatabase(backupUri: string): Promise<void> {
  const dbDir = new Directory(Paths.document, 'SQLite');
  if (!dbDir.exists) {
    dbDir.create();
  }

  const sourceFile = new File(backupUri);
  const targetFile = new File(dbDir, DB_NAME);
  await sourceFile.copy(targetFile, { overwrite: true });
}

/**
 * Pick a backup file using the system file picker and restore it
 */
export async function pickAndRestoreBackup(): Promise<void> {
  const result = await File.pickFileAsync({
    mimeTypes: ['application/octet-stream', 'application/x-sqlite3', '*/*'],
  });

  if (result.canceled) return;

  await restoreDatabase(result.result.uri);
}
