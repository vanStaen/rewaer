import React from "react";
import { useLocation } from "react-router-dom";

import { ErrorState } from "@components/ErrorState/ErrorState";

import { AppErrorBoundary } from "./AppErrorBoundary";

/**
 * Shows the error state, with "Try again", when a page crashes, instead of a
 * blank screen. The menu stays usable: going to another page clears it.
 */
export const PageErrorBoundary: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { pathname } = useLocation();
  return (
    <AppErrorBoundary
      resetKey={pathname}
      fallback={(error, reset) => <ErrorState error={error} onRetry={reset} />}
    >
      {children}
    </AppErrorBoundary>
  );
};
