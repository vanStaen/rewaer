import { useEffect } from "react";

// CSS variable with the height the on-screen keyboard covers at the bottom
// of the page, for elements fixed or sticky to the bottom of the screen
export const KEYBOARD_INSET_VAR = "--keyboardInset";

/**
 * Part of the layout viewport hidden by the on-screen keyboard, in pixels.
 * iOS (and Android Chrome by default) keep the page at its full height when
 * the keyboard opens and only shrink the visual viewport, so an element at
 * `bottom: 0` ends up behind the keyboard. 0 where the page itself shrinks
 * (or without the visualViewport API).
 */
export const getKeyboardInset = (): number => {
  const viewport = window.visualViewport;
  if (!viewport) return 0;
  const hidden = window.innerHeight - viewport.height - viewport.offsetTop;
  return Math.max(0, Math.round(hidden));
};

/**
 * Keeps `--keyboardInset` on the root element up to date while the
 * component is mounted, so that its CSS can lift bottom bars above the
 * keyboard: `bottom: var(--keyboardInset, 0px)`.
 */
export const useKeyboardInset = (): void => {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;

    const update = (): void => {
      root.style.setProperty(KEYBOARD_INSET_VAR, `${getKeyboardInset()}px`);
    };

    update();
    // Resizes when the keyboard opens or closes, scrolls when iOS moves the
    // visual viewport to show the focused field
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty(KEYBOARD_INSET_VAR);
    };
  }, []);
};
