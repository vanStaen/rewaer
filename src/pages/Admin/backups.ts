import { apiJson } from "@helpers/api";

// A backup of the database, saved on S3 (cvs-database-backups/rewaer)
export interface Backup {
  key: string;
  // In bytes
  size: number;
  lastModified: string;
}

export interface CreatedBackup {
  key: string;
  createdAt: string;
  // Rows saved, by table
  rows: Record<string, number>;
}

export interface RestoreResult {
  key: string;
  // Rows restored, by table
  restored: Record<string, number>;
  // Tables of the backup the app doesn't have anymore
  skipped: string[];
  // The backup of the content before the restore
  safetyBackup: string;
}

// Added by the server to the name of the backup taken before a restore
export const BEFORE_RESTORE_SUFFIX = "_before-restore";

export const isBeforeRestore = (backup: Backup): boolean =>
  backup.key.endsWith(`${BEFORE_RESTORE_SUFFIX}.json`);

export const fetchBackups = async (): Promise<Backup[]> =>
  (await apiJson<{ backups: Backup[] }>("/admin/backups", "GET")).backups;

export const createBackup = (): Promise<CreatedBackup> =>
  apiJson<CreatedBackup>("/admin/backups", "POST");

// Replaces all the content of the database with the backup. Admin only.
export const restoreBackup = (key: string): Promise<RestoreResult> =>
  apiJson<RestoreResult>("/admin/backups/restore", "POST", { key });

// Deletes a backup from S3, for good. Admin only.
export const deleteBackup = (key: string): Promise<{ key: string }> =>
  apiJson<{ key: string }>("/admin/backups", "DELETE", { key });
