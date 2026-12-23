import { act, renderHook } from "@testing-library/react";

import {
  VISIBLE_HEIGHT_VAR,
  VISIBLE_TOP_VAR,
  isKeyboardOpen,
  useKeyboardOpen,
} from "./useKeyboardOpen";

// jsdom has no visualViewport: a fake one, with its resize and scroll events
class FakeVisualViewport extends EventTarget {
  height: number;
  offsetTop = 0;
  scale = 1;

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

const cssVar = (name: string) =>
  document.documentElement.style.getPropertyValue(name);

describe("useKeyboardOpen", () => {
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

  it("is closed without the visualViewport API", () => {
    setVisualViewport(undefined);
    expect(isKeyboardOpen()).toBe(false);
    expect(renderHook(() => useKeyboardOpen()).result.current).toBe(false);
  });

  it("ignores browser toolbars and pinch zoom", () => {
    const viewport = new FakeVisualViewport(720);
    setVisualViewport(viewport);
    expect(isKeyboardOpen()).toBe(false);

    viewport.height = 400;
    viewport.scale = 2;
    expect(isKeyboardOpen()).toBe(false);
  });

  it("stays open when iOS moves the page up by the whole keyboard", () => {
    const viewport = new FakeVisualViewport(450);
    viewport.offsetTop = 350;
    setVisualViewport(viewport);
    expect(isKeyboardOpen()).toBe(true);
  });

  it("follows the visible area in CSS variables while open", () => {
    const viewport = new FakeVisualViewport(800);
    setVisualViewport(viewport);
    const { result, unmount } = renderHook(() => useKeyboardOpen());
    expect(result.current).toBe(false);
    expect(cssVar(VISIBLE_HEIGHT_VAR)).toBe("");

    viewport.height = 450;
    act(() => {
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(true);
    expect(cssVar(VISIBLE_TOP_VAR)).toBe("0px");
    expect(cssVar(VISIBLE_HEIGHT_VAR)).toBe("450px");

    viewport.offsetTop = 350;
    act(() => {
      viewport.dispatchEvent(new Event("scroll"));
    });
    expect(cssVar(VISIBLE_TOP_VAR)).toBe("350px");

    viewport.height = 800;
    viewport.offsetTop = 0;
    act(() => {
      viewport.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(false);
    expect(cssVar(VISIBLE_TOP_VAR)).toBe("");
    expect(cssVar(VISIBLE_HEIGHT_VAR)).toBe("");

    // No more updates once unmounted
    unmount();
    viewport.height = 300;
    viewport.dispatchEvent(new Event("resize"));
    expect(cssVar(VISIBLE_HEIGHT_VAR)).toBe("");
  });
});
