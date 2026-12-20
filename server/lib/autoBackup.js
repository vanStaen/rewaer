import { backupService } from "../api/service/backupService.js";

// A backup is made when the newest one is older than this many months
export const BACKUP_MAX_AGE_MONTHS = 3;
// How often the server checks the age of the newest backup
export const BACKUP_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

// The date before which a backup is too old
export const backupDeadline = (now = new Date()) => {
  const deadline = new Date(now);
  deadline.setUTCMonth(deadline.getUTCMonth() - BACKUP_MAX_AGE_MONTHS);
  return deadline;
};

/**
 * Backs up the database when there is no backup yet, or when the newest one
 * is older than BACKUP_MAX_AGE_MONTHS. Returns the new backup, or null.
 */
export const backupIfOutdated = async (
  service = backupService,
  now = new Date(),
) => {
  const [newest] = await service.list();
  if (newest && new Date(newest.lastModified) >= backupDeadline(now)) {
    return null;
  }
  const backup = await service.create();
  console.log(`Created the database backup ${backup.key}`);
  return backup;
};

/**
 * Checks now, then every BACKUP_CHECK_INTERVAL_MS. A failed run is logged
 * and tried again at the next one. The timer never keeps the process alive.
 */
export const scheduleAutoBackup = (
  check = backupIfOutdated,
  interval = BACKUP_CHECK_INTERVAL_MS,
) => {
  const run = () =>
    check().catch((err) =>
      console.error("Automatic database backup failed:", err.message),
    );
  run();
  const timer = setInterval(run, interval);
  timer.unref?.();
  return timer;
};
