// Hosts of the website: a link to them opens the page inside the app
const APP_HOSTS = ["rewaer.com", "www.rewaer.com"];

export type LinkTarget =
  | { kind: "internal"; path: string }
  | { kind: "external"; url: string };

/**
 * Tells how the native app should open a link: as a page of the app (routed
 * by React Router) or in the in-app browser. Returns null when the web view
 * should handle the link as usual: other schemes (mailto:, tel:, …), anchors
 * on the current page and hrefs that are not valid URLs.
 */
export const resolveLinkTarget = (
  href: string,
  currentUrl: string,
): LinkTarget | null => {
  let url: URL;
  let current: URL;
  try {
    current = new URL(currentUrl);
    url = new URL(href, current);
  } catch {
    return null;
  }
  // Compared by scheme and host, not URL.origin: the app is served from
  // capacitor://localhost, whose origin some engines report as "null"
  const sameOrigin =
    url.protocol === current.protocol && url.host === current.host;
  const isWeb = url.protocol === "http:" || url.protocol === "https:";
  if (!sameOrigin && !isWeb) return null;

  const isAppLink = sameOrigin || APP_HOSTS.includes(url.hostname);
  if (!isAppLink) return { kind: "external", url: url.href };

  // A jump to an anchor of the page that is open: let the browser scroll
  const samePage =
    sameOrigin &&
    url.pathname === current.pathname &&
    url.search === current.search;
  if (samePage && url.hash) return null;

  return { kind: "internal", path: `${url.pathname}${url.search}${url.hash}` };
};

/**
 * Opens a web page in the in-app browser (SFSafariViewController on iOS), so
 * the user stays in the app. Falls back to the system browser if the plugin
 * fails.
 */
export const openInAppBrowser = async (url: string): Promise<void> => {
  try {
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url });
  } catch (error) {
    console.error(error);
    window.open(url, "_blank", "noopener,noreferrer");
  }
};
