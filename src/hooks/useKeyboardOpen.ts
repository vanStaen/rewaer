import { useEffect, useState } from "react";

// CSS variables with the part of the page still visible above the on-screen
// keyboard: only set while it is open
export const VISIBLE_TOP_VAR = "--visibleTop";
export const VISIBLE_HEIGHT_VAR = "--visibleHeight";

// Browser toolbars also shrink the visible area, but by less than a keyboard
const MIN_KEYBOARD_HEIGHT = 150;

/**
 * Whether the on-screen keyboard covers a part of the page. iOS (and Android
 * Chrome by default) keep the page at its full height when the keyboard
 * opens, and only shrink the visual viewport. False where the page itself
 * shrinks (or without the visualViewport API).
 */
export const isKeyboardOpen = (): boolean => {
  const viewport = window.visualViewport;
  if (!viewport) return false;
  const pageHeight = Math.max(
    window.innerHeight,
    document.documentElement.clientHeight,
  );
  // Pinch zoom shrinks the visual viewport too: compare at scale 1
  return pageHeight - viewport.height * viewport.scale > MIN_KEYBOARD_HEIGHT;
};

/**
 * Tells whether the on-screen keyboard is open and, while it is, keeps
 * `--visibleTop` and `--visibleHeight` up to date on the root element. A
 * fixed element with this top and height exactly fills the screen above the
 * keyboard, also after iOS moved the page up to show the focused field.
 */
export const useKeyboardOpen = (): boolean => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const { style } = document.documentElement;

    const clear = (): void => {
      style.removeProperty(VISIBLE_TOP_VAR);
      style.removeProperty(VISIBLE_HEIGHT_VAR);
    };

    const update = (): void => {
      const open = isKeyboardOpen();
      if (open) {
        style.setProperty(VISIBLE_TOP_VAR, `${viewport.offsetTop}px`);
        style.setProperty(VISIBLE_HEIGHT_VAR, `${viewport.height}px`);
      } else {
        clear();
      }
      setIsOpen(open);
    };

    update();
    // Resizes when the keyboard opens or closes, scrolls when iOS moves the
    // visual viewport to show the focused field
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      clear();
    };
  }, []);

  return isOpen;
};
