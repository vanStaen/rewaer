import React from "react";

export interface AppErrorBoundaryProps {
  children: React.ReactNode;
  /** What to show instead of the crashed tree; `reset` renders it again. */
  fallback: (error: unknown, reset: () => void) => React.ReactNode;
  /**
   * When it changes (e.g. the path after a navigation), a crashed tree is
   * rendered again, so that the user can leave a broken page.
   */
  resetKey?: unknown;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  error: unknown;
}

/**
 * Catches an error thrown while rendering a page, so that the app shows an
 * error screen with "Try again" instead of a blank page.
 *
 * A class component on purpose: React offers error boundaries only through
 * getDerivedStateFromError / componentDidCatch, which have no hook.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error("The app crashed:", error, info.componentStack);
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.reset();
    }
  }

  reset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return this.props.fallback(this.state.error, this.reset);
    }
    return this.props.children;
  }
}
