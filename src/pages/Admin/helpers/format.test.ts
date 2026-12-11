import {
  formatGrowth,
  formatLastSeen,
  formatMonth,
  formatRelative,
  niceTicks,
} from "./format";
import { isAdminUser } from "./isAdmin";

describe("niceTicks", () => {
  it("uses steps of 1, 2 or 5", () => {
    expect(niceTicks(3)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(17)).toEqual([0, 5, 10, 15, 20]);
    expect(niceTicks(130)).toEqual([0, 50, 100, 150]);
  });

  it("never uses fractional steps for small counts", () => {
    expect(niceTicks(1)).toEqual([0, 1]);
    expect(niceTicks(2)).toEqual([0, 1, 2]);
  });

  it("has a range even without data", () => {
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe("format helpers", () => {
  it("formats months", () => {
    expect(formatMonth("2024-03")).toBe("Mar 2024");
    expect(formatMonth("2024-03", true)).toBe("Mar 24");
  });

  it("formats growth with a sign", () => {
    expect(formatGrowth(0.25)).toBe("+25%");
    expect(formatGrowth(-0.1)).toBe("−10%");
    expect(formatGrowth(null)).toBeNull();
  });

  it("formats relative dates", () => {
    const now = new Date("2024-06-15T12:00:00Z");
    expect(formatRelative(null, now)).toBe("Never");
    expect(formatRelative("2024-06-15T08:00:00Z", now)).toBe("Today");
    expect(formatRelative("2024-06-05T12:00:00Z", now)).toBe("10 days ago");
  });
});

describe("isAdminUser", () => {
  it("is only true for the user 1", () => {
    expect(isAdminUser(1)).toBe(true);
    expect(isAdminUser("1")).toBe(true);
    expect(isAdminUser(2)).toBe(false);
    expect(isAdminUser(null)).toBe(false);
  });
});

describe("formatLastSeen", () => {
  const now = new Date("2024-06-15T12:00:00Z");
  it("is precise within the last day, then relative in days", () => {
    expect(formatLastSeen(null, now)).toBe("Never");
    expect(formatLastSeen("2024-06-15T11:59:40Z", now)).toBe("Just now");
    expect(formatLastSeen("2024-06-15T11:35:00Z", now)).toBe("25 min ago");
    expect(formatLastSeen("2024-06-15T07:00:00Z", now)).toBe("5 h ago");
    expect(formatLastSeen("2024-06-12T12:00:00Z", now)).toBe("3 days ago");
  });
});
