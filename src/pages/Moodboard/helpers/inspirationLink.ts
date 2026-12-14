/**
 * Returns the link of an inspiration as a URL safe to open (http or https),
 * or null when there is none or it is not a web link.
 */
export const getSafeInspirationLink = (link: string | null | undefined) => {
  if (!link?.trim()) return null;
  const value = link.trim();
  try {
    const url = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`,
    );
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
};

/** Short label of a link: its host name, without "www." */
export const getInspirationLinkLabel = (url: URL): string =>
  url.hostname.replace(/^www\./, "");
