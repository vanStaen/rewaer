/**
 * The user fields to save to archive (or restore) an account: archiving
 * stores when, so that the account can be deleted for good 30 days later.
 */
export const archiveFields = (archived, now = new Date()) => ({
  archived,
  archivedAt: archived ? now : null,
});
