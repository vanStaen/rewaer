const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/**
 * "3 hours ago", "il y a 2 jours"…: how long ago a timestamp was, in the
 * language of the user. Null under a minute (shown as "just now").
 */
export const formatRelativeTime = (
  timestamp: number,
  language: string,
  now: number = Date.now(),
): string | null => {
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  const format = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (seconds >= size) {
      return format.format(-Math.floor(seconds / size), unit);
    }
  }
  return null;
};
