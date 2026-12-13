import { archiveFields } from "./archiveFields.js";

describe("archiveFields", () => {
  it("stores when the account was archived", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    expect(archiveFields(true, now)).toEqual({
      archived: true,
      archivedAt: now,
    });
  });

  it("clears the date when the account is restored", () => {
    expect(archiveFields(false)).toEqual({ archived: false, archivedAt: null });
  });
});
