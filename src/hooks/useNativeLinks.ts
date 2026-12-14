import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { openInAppBrowser, resolveLinkTarget } from "@helpers/externalLinks";
import { isNativeApp } from "@helpers/platform";

/**
 * In the native app (Capacitor), handles the taps on links:
 * - links to other websites open in the in-app browser, instead of leaving
 *   the app for Safari;
 * - links to pages of the app are routed by React Router, instead of
 *   reloading the whole app (also when they ask for a new tab).
 *
 * Does nothing on the website, where links keep their usual behaviour.
 * Must be used inside the router.
 */
export function useNativeLinks(): void {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isNativeApp()) return undefined;

    const handleClick = (event: MouseEvent) => {
      // Already handled, e.g. by a React Router <Link>
      if (event.defaultPrevented || event.button !== 0) return;
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.hasAttribute("download")) return;

      const target = resolveLinkTarget(
        anchor.getAttribute("href") ?? "",
        window.location.href,
      );
      if (!target) return;

      event.preventDefault();
      if (target.kind === "external") {
        openInAppBrowser(target.url);
      } else {
        navigate(target.path);
      }
    };

    // Bubble phase: runs after React's own handlers, so that the links they
    // handle (event.defaultPrevented) are left alone
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [navigate]);
}
