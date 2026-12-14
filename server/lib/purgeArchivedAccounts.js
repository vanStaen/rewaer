import { adminService } from "../api/service/adminService.js";

// Accounts archived by their users are deleted for good this many days later
// (the settings and the help tell the users so)
export const PURGE_AFTER_DAYS = 30;
// How often the server looks for accounts to delete
export const PURGE_INTERVAL_MS = 24 * 60 * 60 * 1000;

/**
 * Deletes for good, with all their data and photos, the accounts archived for
 * at least PURGE_AFTER_DAYS. Logs only counts and ids, never user details.
 */
export const purgeArchivedAccounts = async (service = adminService) => {
  const result = await service.deleteArchivedOlderThan(PURGE_AFTER_DAYS);
  if (result.deleted) {
    console.log(`Deleted ${result.deleted} archived account(s)`);
  }
  if (result.failed.length) {
    console.error(
      `Could not delete archived account(s): ${result.failed
        .map(({ id }) => id)
        .join(", ")}`,
    );
  }
  return result;
};

/**
 * Runs the purge now, then every PURGE_INTERVAL_MS. A failed run is logged
 * and tried again at the next one. The timer never keeps the process alive.
 */
export const scheduleArchivedAccountsPurge = (
  purge = purgeArchivedAccounts,
  interval = PURGE_INTERVAL_MS,
) => {
  const run = () =>
    purge().catch((err) =>
      console.error("Purging archived accounts failed:", err.message),
    );
  run();
  const timer = setInterval(run, interval);
  timer.unref?.();
  return timer;
};
