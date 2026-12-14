import { formatRelativeTime } from "./relativeTime";

const NOW = Date.UTC(2026, 11, 5, 12);
const ago = (seconds: number) => NOW - seconds * 1000;

describe("formatRelativeTime", () => {
  it("is null under a minute", () => {
    expect(formatRelativeTime(ago(30), "en", NOW)).toBeNull();
    expect(formatRelativeTime(NOW + 5000, "en", NOW)).toBeNull();
  });

  it("uses the largest unit", () => {
    expect(formatRelativeTime(ago(5 * 60), "en", NOW)).toBe("5 minutes ago");
    expect(formatRelativeTime(ago(3 * 3600), "en", NOW)).toBe("3 hours ago");
    expect(formatRelativeTime(ago(2 * 24 * 3600), "en", NOW)).toBe(
      "2 days ago",
    );
    expect(formatRelativeTime(ago(400 * 24 * 3600), "en", NOW)).toBe(
      "last year",
    );
  });

  it("speaks the language of the user", () => {
    expect(formatRelativeTime(ago(3 * 3600), "fr", NOW)).toBe(
      "il y a 3 heures",
    );
  });
});
