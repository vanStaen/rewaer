import { useEffect, useRef } from "react";

import { authStore } from "@stores/authStore/authStore.js";
import { useGoHome } from "./useGoHome";

/**
 * Sends logged-out users to the home page (the welcome page with the login
 * form) from pages that need an account, through React Router instead of a
 * full page load.
 *
 * Nobody is sent away while the access check is still running. The redirect
 * replaces the history entry, so "back" does not return to a page that would
 * only redirect again.
 *
 * Like the effect it replaces, it only reacts to changes of
 * `authStore.hasAccess` (and to the page being opened), not to the end of the
 * access check: changing that would also send logged-out visitors away from
 * pages they can reach today (e.g. a public profile opened from a link while
 * the check was running).
 *
 * Call it from a component wrapped in `observer`.
 */
export function useRedirectIfLoggedOut(): void {
  // goHome changes with the location, which is no reason to check again:
  // read the latest one through a ref instead of making it a dependency
  const goHome = useGoHome();
  const goHomeRef = useRef(goHome);
  goHomeRef.current = goHome;

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      goHomeRef.current({ replace: true });
    }
  }, [authStore.hasAccess]);
}
