import { useEffect, useRef, useState } from "react";
import type React from "react";

import { switchElement } from "./switchElement.js";

// the required distance between touchStart and touchEnd to be detected as a swipe
const MIN_SWIPE_DISTANCE = 100;
const SWIPE_THROTTLE_MS = 500;

const isModalOpen = (): boolean =>
  Array.from(document.querySelectorAll<HTMLElement>(".ant-modal-wrap")).some(
    (modal) => modal.style.display !== "none",
  );

interface UseDetailNavigationOptions {
  page: "items" | "looks";
  showPrivate: boolean;
  onClose: () => void;
  /** Called with the element shown after an arrow key or a swipe */
  onSwitch?: (element: { id: number | string }) => void;
  /**
   * Push a history entry and close the detail on browser back. Pages whose
   * detail view has its own URL leave the history to the router instead.
   */
  handleBrowserBack?: boolean;
}

export interface DetailNavigationHandlers {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
}

/**
 * Keyboard (Escape / arrows), browser-back and swipe navigation shared by the
 * item and look detail pages.
 */
export const useDetailNavigation = ({
  page,
  showPrivate,
  onClose,
  onSwitch,
  handleBrowserBack = true,
}: UseDetailNavigationOptions): DetailNavigationHandlers => {
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const throttling = useRef(false);

  // Keep the latest values reachable from the (once registered) listeners
  const latest = useRef({ page, showPrivate, onClose, onSwitch });
  latest.current = { page, showPrivate, onClose, onSwitch };

  const switchTo = (next: boolean) => {
    const { page, showPrivate, onSwitch } = latest.current;
    const element = switchElement(next, showPrivate, page);
    if (element) onSwitch?.(element);
  };

  useEffect(() => {
    if (handleBrowserBack) {
      const url = new URL(window.location.href);
      history.pushState({}, "", url);
    }

    const browserBackHandler = (e: PopStateEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      latest.current.onClose();
    };

    const keydownEventHandler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (isTyping || isModalOpen()) return;

      const keyPressed = event.key.toLowerCase();
      if (keyPressed === "escape") {
        event.preventDefault();
        latest.current.onClose();
      } else if (keyPressed === "arrowleft") {
        event.preventDefault();
        switchTo(false);
      } else if (keyPressed === "arrowright") {
        event.preventDefault();
        switchTo(true);
      }
    };

    window.addEventListener("keydown", keydownEventHandler);
    if (handleBrowserBack) {
      window.addEventListener("popstate", browserBackHandler);
    }
    return () => {
      window.removeEventListener("keydown", keydownEventHandler);
      window.removeEventListener("popstate", browserBackHandler);
    };
  }, []);

  const onTouchMove = (e: React.TouchEvent) =>
    setTouchEnd(e.targetTouches[0].clientX);

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null); // otherwise the swipe is fired even with usual touch events
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > MIN_SWIPE_DISTANCE;
    const isRightSwipe = distance < -MIN_SWIPE_DISTANCE;
    if (throttling.current) return;
    throttling.current = true;
    if (isRightSwipe) {
      switchTo(false);
    } else if (isLeftSwipe) {
      switchTo(true);
    }
    setTimeout(() => {
      throttling.current = false;
    }, SWIPE_THROTTLE_MS);
  };

  return { onTouchStart, onTouchMove, onTouchEnd };
};
