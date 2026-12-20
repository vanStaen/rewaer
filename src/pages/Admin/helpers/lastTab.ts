const STORAGE_KEY = "rewaer.admin.lastTab";

// The last admin tab opened, kept in this browser to reopen it next time.
// Storage can be unavailable (private mode, blocked): then nothing is kept.
export const readLastTab = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export const saveLastTab = (tab: string): void => {
  try {
    localStorage.setItem(STORAGE_KEY, tab);
  } catch {
    // Not kept: the first tab opens next time
  }
};

// The tab to open: the one in the link, else "dev" when it exists (in
// development), else the last tab opened, else the first one.
export const pickTab = (
  tabs: string[],
  linked: string | null,
  lastTab: string | null,
): string | undefined => {
  if (linked && tabs.includes(linked)) return linked;
  if (tabs.includes("dev")) return "dev";
  if (lastTab && tabs.includes(lastTab)) return lastTab;
  return tabs[0];
};
