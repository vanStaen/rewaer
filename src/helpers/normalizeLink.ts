/**
 * Turns user input into a safe, absolute http(s) URL.
 * Adds "https://" when no scheme is given. Returns null when the value is
 * empty or isn't a valid http(s) URL (e.g. "javascript:" links).
 */
export const normalizeLink = (
  value: string | null | undefined,
): string | null => {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost")
      return null;
    return url.href;
  } catch {
    return null;
  }
};

/** Short, readable version of a link, e.g. "shop.com/product/123" */
export const displayLink = (href: string): string =>
  href.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
