const integer = new Intl.NumberFormat("en-US");
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatNumber = (value: number): string =>
  Number.isInteger(value) ? integer.format(value) : decimal.format(value);

// Axis ticks: in full under 10,000, compact above
export const formatTick = (value: number, max: number): string =>
  max >= 10000 ? compact.format(value) : integer.format(value);

export const formatPercent = (ratio: number, digits = 0): string =>
  `${(ratio * 100).toFixed(digits)}%`;

export const formatGrowth = (ratio: number | null): string | null => {
  if (ratio === null || !Number.isFinite(ratio)) return null;
  const sign = ratio > 0 ? "+" : ratio < 0 ? "−" : "±";
  return `${sign}${Math.abs(ratio * 100).toFixed(0)}%`;
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// "2024-03" -> "Mar 2024", short: "Mar 24"
export const formatMonth = (month: string, short = false): string => {
  const [year, m] = month.split("-");
  const name = MONTHS[Number(m) - 1] ?? m;
  return short ? `${name} ${year.slice(2)}` : `${name} ${year}`;
};

// "2024-03-15" -> "15 Mar"
export const formatDay = (day: string, withYear = false): string => {
  const [year, m, d] = day.split("-");
  const label = `${Number(d)} ${MONTHS[Number(m) - 1] ?? m}`;
  return withYear ? `${label} ${year}` : label;
};

export const formatDate = (iso: string | null): string => {
  if (!iso) return "—";
  const date = new Date(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const daysSince = (iso: string | null, now: Date): number | null =>
  iso ? Math.floor((now.getTime() - new Date(iso).getTime()) / 86400000) : null;

export const formatRelative = (iso: string | null, now: Date): string => {
  const days = daysSince(iso, now);
  if (days === null) return "Never";
  if (days < 1) return "Today";
  if (days < 2) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} mo ago`;
  return `${Math.floor(days / 365)} y ago`;
};

// Clean axis ticks (steps of 1, 2 or 5 x 10^n) from 0 to at least max.
// The charts plot counts: the step is never below 1.
export const niceTicks = (max: number, count = 4): number[] => {
  if (max <= 0) return [0, 1];
  const rough = Math.max(1, max / count);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  const step =
    (residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10) *
    magnitude;
  const ticks = [];
  for (let v = 0; v < max + step; v += step) {
    ticks.push(Math.round(v * 1e6) / 1e6);
    if (v >= max) break;
  }
  return ticks;
};

// Finer than formatRelative for the last day: "5 min ago", "3 h ago"
export const formatLastSeen = (iso: string | null, now: Date): string => {
  if (!iso) return "Never";
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return formatRelative(iso, now);
};

// "15 Mar 2024, 09:05 UTC"
export const formatDateTime = (iso: string): string => {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${formatDate(iso)}, ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
};
