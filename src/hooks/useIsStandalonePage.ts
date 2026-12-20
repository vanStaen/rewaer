import { useLocation } from "react-router-dom";

/**
 * Pages that fill the whole screen on their own, without the app's menu bar
 * and footer, even when the user is logged in: the landing pages of the
 * links in the emails (email verification, password reset).
 */
const STANDALONE_PATH_PREFIXES = ["/emailverify/", "/recoverpwd/"];

/** Whether the current route is a standalone page (see above). */
export function useIsStandalonePage(): boolean {
  const { pathname } = useLocation();
  return STANDALONE_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}
