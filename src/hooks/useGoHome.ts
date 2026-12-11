import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { HOME_PATH } from "@helpers/routes";

interface GoHomeOptions {
  /**
   * Replace the current history entry instead of adding one, so that the
   * browser "back" button does not return to a page that only redirects
   * again (or to a one-time link, e.g. an email verification).
   */
  replace?: boolean;
}

/**
 * Returns a function that goes to the home page through React Router.
 *
 * Use it instead of `window.location.href = "/"`: a full page load restarts
 * the whole app (and can end on a blank page inside a native WebView, e.g.
 * the Capacitor iOS app), while the router only swaps the page and keeps the
 * state of the MobX stores.
 */
export function useGoHome(): (options?: GoHomeOptions) => void {
  const navigate = useNavigate();
  return useCallback(
    (options: GoHomeOptions = {}) =>
      navigate(HOME_PATH, { replace: options.replace ?? false }),
    [navigate],
  );
}
