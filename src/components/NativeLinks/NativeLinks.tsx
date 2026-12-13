import { useNativeLinks } from "@hooks/useNativeLinks";

/**
 * Opens links the native way in the iOS / Android app (see useNativeLinks).
 * Renders nothing; place it inside the router.
 */
export const NativeLinks = (): null => {
  useNativeLinks();
  return null;
};
