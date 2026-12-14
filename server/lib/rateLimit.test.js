import { createRateLimit } from "./rateLimit.js";

describe("createRateLimit", () => {
  it("allows `max` calls per key in the window, then refuses", () => {
    const allow = createRateLimit({ max: 2, windowMs: 1000 });
    expect(allow("a", 0)).toBe(true);
    expect(allow("a", 10)).toBe(true);
    expect(allow("a", 20)).toBe(false);
    // Another key has its own count
    expect(allow("b", 20)).toBe(true);
  });

  it("allows again once the window has passed", () => {
    const allow = createRateLimit({ max: 1, windowMs: 1000 });
    expect(allow("a", 0)).toBe(true);
    expect(allow("a", 500)).toBe(false);
    expect(allow("a", 1001)).toBe(true);
  });
});
