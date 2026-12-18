import { act, renderHook } from "@testing-library/react";

import {
  KEYBOARD_INSET_VAR,
  getKeyboardInset,
  useKeyboardInset,
} from "./useKeyboardInset";

// jsdom has no visualViewport: a fake one, with its resize and scroll events
class FakeVisualViewport extends EventTarget {
  height: number;
  offsetTop = 0;

  constructor(height: number) {
    super();
    this.height = height;
  }
}

const setVisualViewport = (viewport: FakeVisualViewport | undefined) => {
  Object.defineProperty(window, "visualViewport", {
    configurable: true,
    value: viewport,
  });
};

const insetVar = () =>
  document.documentElement.style.getPropertyValue(KEYBOARD_INSET_VAR);

describe("useKeyboardInset", () => {
  const initialHeight = window.innerHeight;

  beforeEach(() => {
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 800,
    });
  });

  afterEach(() => {
    setVisualViewport(undefined);
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: initialHeight,
    });
  });

  it("is 0 without the visualViewport API", () => {
    setVisualViewport(undefined);
    expect(getKeyboardInset()).toBe(0);
  });

  it("is the part of the page hidden under the keyboard", () => {
    const viewport = new FakeVisualViewport(500);
    setVisualViewport(viewport);
    expect(getKeyboardInset()).toBe(300);

    // iOS scrolls the visual viewport down to show the focused field
    viewport.offsetTop = 100;
    expect(getKeyboardInset()).toBe(200);
  });

  it("is never negative", () => {
    setVisualViewport(new FakeVisualViewport(900));
    expect(getKeyboardInset()).toBe(0);
  });

  it("follows the keyboard in a CSS variable while mounted", () => {
    const viewport = new FakeVisualViewport(800);
    setVisualViewport(viewport);
    const { unmount } = renderHook(() => useKeyboardInset());
    expect(insetVar()).toBe("0px");

    viewport.height = 450;
    act(() => {
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(insetVar()).toBe("350px");

    viewport.offsetTop = 50;
    act(() => {
      viewport.dispatchEvent(new Event("scroll"));
    });
    expect(insetVar()).toBe("300px");

    unmount();
    expect(insetVar()).toBe("");

    // No more updates once unmounted
    viewport.height = 300;
    viewport.dispatchEvent(new Event("resize"));
    expect(insetVar()).toBe("");
  });
});
