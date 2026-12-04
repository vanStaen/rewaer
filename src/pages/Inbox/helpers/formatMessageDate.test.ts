import dayjs from "dayjs";
import { formatMessageDate, formatMessageTime } from "./formatMessageDate";

const now = dayjs("2026-12-04T15:00:00");

describe("formatMessageDate", () => {
  it("shows the time for today, the day this year, the year before", () => {
    expect(formatMessageDate("2026-12-04T09:05:00", now)).toBe("09:05");
    expect(formatMessageDate("2026-03-02T09:05:00", now)).toBe("2 Mar");
    expect(formatMessageDate("2025-03-02T09:05:00", now)).toBe("2 Mar 2025");
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatMessageDate(null, now)).toBe("");
    expect(formatMessageDate("nope", now)).toBe("");
  });
});

describe("formatMessageTime", () => {
  it("adds the time to older dates", () => {
    expect(formatMessageTime("2026-12-04T09:05:00", now)).toBe("09:05");
    expect(formatMessageTime("2026-03-02T09:05:00", now)).toBe("2 Mar, 09:05");
  });
});
