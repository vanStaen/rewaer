/** Most links of one message that get a preview */
export const MAX_LINK_PREVIEWS = 3;

const URL_PATTERN = /\bhttps?:\/\/[^\s<>"']+/gi;
// Punctuation that ends a sentence rather than the link
const TRAILING = /[.,;:!?*)\]}'"]+$/;

const trimUrl = (raw: string): string => {
  let url = raw.replace(TRAILING, "");
  // Keep a closing parenthesis when the link opened one (Wikipedia links)
  while (raw.length > url.length && raw[url.length] === ")") {
    const opened = (url.match(/\(/g) ?? []).length;
    const closed = (url.match(/\)/g) ?? []).length;
    if (opened <= closed) break;
    url += ")";
  }
  return url;
};

/** The distinct http(s) links of a message, in order, at most `max` */
export const extractUrls = (
  text: string,
  max = MAX_LINK_PREVIEWS,
): string[] => {
  const urls: string[] = [];
  for (const [raw] of text.matchAll(URL_PATTERN)) {
    const candidate = trimUrl(raw);
    let url: URL;
    try {
      url = new URL(candidate);
    } catch {
      continue;
    }
    if (!url.hostname.includes(".") && url.hostname !== "localhost") continue;
    if (!urls.includes(candidate)) urls.push(candidate);
    if (urls.length >= max) break;
  }
  return urls;
};

/** Host of a link without "www.", for the preview card */
export const displayHost = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
