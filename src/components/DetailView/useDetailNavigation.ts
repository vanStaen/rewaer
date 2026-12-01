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
}: UseDetailNavigationOptions): DetailNavigationHandlers => {
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const throttling = useRef(false);

  // Keep the latest values reachable from the (once registered) listeners
  const latest = useRef({ page, showPrivate, onClose });
  latest.current = { page, showPrivate, onClose };

  useEffect(() => {
    const url = new URL(window.location.href);
    history.pushState({}, "", url);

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

      const { page, showPrivate, onClose } = latest.current;
      const keyPressed = event.key.toLowerCase();
      if (keyPressed === "escape") {
        event.preventDefault();
        onClose();
      } else if (keyPressed === "arrowleft") {
        event.preventDefault();
        switchElement(false, showPrivate, page);
      } else if (keyPressed === "arrowright") {
        event.preventDefault();
        switchElement(true, showPrivate, page);
      }
    };

    window.addEventListener("keydown", keydownEventHandler);
    window.addEventListener("popstate", browserBackHandler);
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
      switchElement(false, showPrivate, page);
    } else if (isLeftSwipe) {
      switchElement(true, showPrivate, page);
    }
    setTimeout(() => {
      throttling.current = false;
    }, SWIPE_THROTTLE_MS);
  };

  return { onTouchStart, onTouchMove, onTouchEnd };
};
