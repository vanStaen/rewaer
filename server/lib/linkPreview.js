import http from "http";
import https from "https";
import dns from "dns";
import net from "net";

// Short previews (title, description, picture) of the links sent in messages.
// The page is fetched by the server: the browser can't read other sites.
// Only public http(s) addresses are fetched, so a link can't make the server
// reach its own network.

const TIMEOUT_IN_MILLISECONDS = 5000;
const MAX_REDIRECTS = 3;
/** The head of a page is enough: the rest isn't read */
const MAX_BYTES = 512 * 1024;
const CACHE_IN_MILLISECONDS = 6 * 60 * 60 * 1000;
/** A page that had no preview may be up again soon: it is tried again sooner */
const FAILURE_CACHE_IN_MILLISECONDS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 300;
export const URL_MAX_LENGTH = 2048;

export class LinkPreviewError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** The url, if it is a valid http(s) one, else null */
export const normalizeUrl = (value) => {
  if (typeof value !== "string" || value.length > URL_MAX_LENGTH) return null;
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  url.hash = "";
  return url;
};

const ipv4ToNumber = (ip) =>
  ip.split(".").reduce((acc, part) => acc * 256 + Number(part), 0);

const IPV4_BLOCKED = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
].map(([base, bits]) => [ipv4ToNumber(base), bits]);

const isBlockedIpv4 = (ip) => {
  const value = ipv4ToNumber(ip);
  return IPV4_BLOCKED.some(([base, bits]) => {
    const size = 2 ** (32 - bits);
    return value >= base && value < base + size;
  });
};

/** Whether an address is local, private or otherwise not on the internet */
export const isPrivateAddress = (address) => {
  const ip = address.replace(/^\[|\]$/g, "").toLowerCase();
  const version = net.isIP(ip);
  if (version === 4) return isBlockedIpv4(ip);
  if (version !== 6) return true;
  // IPv4 written as IPv6 (::ffff:1.2.3.4)
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isBlockedIpv4(mapped[1]);
  if (/^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(ip)) return true;
  if (ip === "::" || ip === "::1") return true;
  return (
    /^f[cd]/.test(ip) || // unique local
    /^fe[89ab]/.test(ip) || // link local
    /^ff/.test(ip) || // multicast
    /^64:ff9b:/.test(ip) || // NAT64
    /^2001:db8:/.test(ip) || // documentation
    /^2002:/.test(ip) // 6to4
  );
};

// Resolves the host, and refuses it if any address is private. Used as the
// lookup of the request itself, so the address checked is the one connected.
const safeLookup = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    const list = Array.isArray(addresses) ? addresses : [addresses];
    if (!list.length || list.some((a) => isPrivateAddress(a.address))) {
      return callback(new LinkPreviewError("This address can't be previewed"));
    }
    if (options?.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

// One GET, without following redirects. Resolves { status, headers, body }.
const requestOnce = (url) =>
  new Promise((resolve, reject) => {
    if (net.isIP(url.hostname.replace(/^\[|\]$/g, ""))) {
      if (isPrivateAddress(url.hostname)) {
        reject(new LinkPreviewError("This address can't be previewed"));
        return;
      }
    }
    const client = url.protocol === "https:" ? https : http;
    const req = client.get(
      url,
      {
        lookup: safeLookup,
        timeout: TIMEOUT_IN_MILLISECONDS,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; RewaerLinkPreview/1.0)",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en,*;q=0.5",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const type = String(res.headers["content-type"] ?? "");
        if (status >= 300 && status < 400) {
          res.resume();
          resolve({ status, headers: res.headers, body: "" });
          return;
        }
        if (status !== 200 || !/html/i.test(type)) {
          res.resume();
          resolve({ status, headers: res.headers, body: "" });
          return;
        }
        const chunks = [];
        let size = 0;
        res.on("data", (chunk) => {
          chunks.push(chunk);
          size += chunk.length;
          if (size >= MAX_BYTES) res.destroy();
        });
        const done = () =>
          resolve({
            status,
            headers: res.headers,
            body: Buffer.concat(chunks).subarray(0, MAX_BYTES).toString("utf8"),
          });
        res.on("end", done);
        res.on("close", done);
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new LinkPreviewError("Timed out")));
    req.on("error", reject);
  });

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export const decodeEntities = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === "#") {
      const n =
        code[1].toLowerCase() === "x"
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);
      try {
        return String.fromCodePoint(n);
      } catch {
        return whole;
      }
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });

const clean = (text, maxLength) => {
  if (!text) return null;
  const value = decodeEntities(text).replace(/\s+/g, " ").trim();
  if (!value) return null;
  return value.length > maxLength
    ? `${value.slice(0, maxLength - 1).trimEnd()}…`
    : value;
};

const readAttributes = (tag) => {
  const attributes = {};
  const re = /([a-z_:.-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
  for (const match of tag.matchAll(re)) {
    attributes[match[1].toLowerCase()] = match[3] ?? match[4] ?? match[5];
  }
  return attributes;
};

/** Title, description, picture and site name of a page, from its HTML */
export const parseLinkPreview = (html, pageUrl) => {
  const head = html.split(/<\/head>/i)[0];
  const meta = {};
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = readAttributes(tag);
    const key = (attributes.property ?? attributes.name)?.toLowerCase();
    if (key && attributes.content !== undefined && !(key in meta)) {
      meta[key] = attributes.content;
    }
  }
  const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];

  let image = null;
  const imageValue =
    meta["og:image:secure_url"] ??
    meta["og:image"] ??
    meta["og:image:url"] ??
    meta["twitter:image"] ??
    meta["twitter:image:src"];
  if (imageValue) {
    try {
      const imageUrl = new URL(decodeEntities(imageValue.trim()), pageUrl);
      if (imageUrl.protocol === "https:" || imageUrl.protocol === "http:") {
        image = imageUrl.href.slice(0, URL_MAX_LENGTH);
      }
    } catch {
      // not a valid url: no picture
    }
  }

  return {
    url: String(pageUrl),
    title: clean(
      meta["og:title"] ?? meta["twitter:title"] ?? titleTag,
      TITLE_MAX_LENGTH,
    ),
    description: clean(
      meta["og:description"] ?? meta["twitter:description"] ?? meta.description,
      DESCRIPTION_MAX_LENGTH,
    ),
    image,
    siteName: clean(meta["og:site_name"], TITLE_MAX_LENGTH),
  };
};

/** Fetches a page and reads its preview. Throws a LinkPreviewError. */
export const fetchLinkPreview = async (value, request = requestOnce) => {
  let url = normalizeUrl(value);
  if (!url) throw new LinkPreviewError("Invalid url");
  for (let redirects = 0; ; redirects++) {
    let response;
    try {
      response = await request(url);
    } catch (err) {
      if (err instanceof LinkPreviewError) throw err;
      throw new LinkPreviewError("The page could not be reached", 404);
    }
    const { status, headers, body } = response;
    if (status >= 300 && status < 400 && headers.location) {
      if (redirects >= MAX_REDIRECTS) {
        throw new LinkPreviewError("Too many redirects", 404);
      }
      let next;
      try {
        next = normalizeUrl(new URL(headers.location, url).href);
      } catch {
        next = null;
      }
      if (!next) throw new LinkPreviewError("Invalid redirect", 404);
      url = next;
      continue;
    }
    if (status !== 200 || !body) {
      throw new LinkPreviewError("No preview for this page", 404);
    }
    const preview = parseLinkPreview(body, url);
    if (!preview.title && !preview.description && !preview.image) {
      throw new LinkPreviewError("No preview for this page", 404);
    }
    return preview;
  }
};

// Recent previews (and failures), so a link sent again isn't fetched again
const cache = new Map();

export const clearLinkPreviewCache = () => cache.clear();

/** fetchLinkPreview, with a cache. Resolves null when there's no preview. */
export const getLinkPreview = async (value, request) => {
  const url = normalizeUrl(value);
  if (!url) throw new LinkPreviewError("Invalid url");
  const key = url.href;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.promise;
  const entry = { expires: Date.now() + CACHE_IN_MILLISECONDS };
  entry.promise = fetchLinkPreview(key, request).catch((err) => {
    console.warn(`No link preview for ${key}: ${err.message}`);
    entry.expires = Date.now() + FAILURE_CACHE_IN_MILLISECONDS;
    return null;
  });
  if (cache.size >= CACHE_MAX_ENTRIES) {
    cache.delete(cache.keys().next().value);
  }
  cache.set(key, entry);
  return entry.promise;
};
