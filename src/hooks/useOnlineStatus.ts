import { useEffect, useState } from "react";

const readOnline = (): boolean =>
  typeof navigator === "undefined" || navigator.onLine !== false;

/**
 * True while the device has a network connection, as the browser (or the
 * iOS WebView) reports it through navigator.onLine and the online / offline
 * events. It can't tell whether the Rewaer server answers: failed requests
 * still show their own error state.
 */
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(readOnline);

  useEffect(() => {
    const update = () => setIsOnline(readOnline());
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    // The connection may have changed between the first render and now
    update();
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return isOnline;
}
