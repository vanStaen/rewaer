import { isTouchScreen, TOUCH_SCREEN_QUERY } from "../touchScreen";

type MatchMedia = typeof window.matchMedia;

describe("isTouchScreen", () => {
  const original = window.matchMedia;

  const mockMatchMedia = (matches: boolean) => {
    const matchMedia = jest.fn(
      (query: string) => ({ matches, media: query }) as MediaQueryList,
    );
    window.matchMedia = matchMedia;
    return matchMedia;
  };

  afterEach(() => {
    window.matchMedia = original;
  });

  it("is true on a touch screen without a mouse", () => {
    const matchMedia = mockMatchMedia(true);
    expect(isTouchScreen()).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith(TOUCH_SCREEN_QUERY);
  });

  it("is false with a mouse or trackpad", () => {
    mockMatchMedia(false);
    expect(isTouchScreen()).toBe(false);
  });

  it("is false where matchMedia is missing", () => {
    window.matchMedia = undefined as unknown as MatchMedia;
    expect(isTouchScreen()).toBe(false);
  });
});
