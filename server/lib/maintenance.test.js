import {
  buildMaintenance,
  MAINTENANCE_MESSAGE_MAX_LENGTH,
  MAINTENANCE_OFF,
  parseMaintenance,
} from "./maintenance.js";

const NOW = new Date("2026-12-06T10:00:00Z");

describe("parseMaintenance", () => {
  it("reads the stored JSON", () => {
    expect(
      parseMaintenance(
        JSON.stringify({
          enabled: true,
          message: "Back at 2",
          since: "2026-12-06T09:00:00.000Z",
        }),
      ),
    ).toEqual({
      enabled: true,
      message: "Back at 2",
      since: "2026-12-06T09:00:00.000Z",
    });
  });

  it.each([null, undefined, "", "not json", "42", "null"])(
    "is off for a missing or broken value (%p)",
    (raw) => {
      expect(parseMaintenance(raw)).toEqual(MAINTENANCE_OFF);
    },
  );

  it("is only on when enabled is exactly true", () => {
    expect(parseMaintenance({ enabled: "true" }).enabled).toBe(false);
  });
});

describe("buildMaintenance", () => {
  const off = { ...MAINTENANCE_OFF };

  it("turns the mode on, with the time it went on", () => {
    expect(
      buildMaintenance({ enabled: true, message: "  Hi  " }, off, NOW),
    ).toEqual({ enabled: true, message: "Hi", since: NOW.toISOString() });
  });

  it("keeps the time it went on when the message changes", () => {
    const on = { enabled: true, message: "a", since: "earlier" };
    expect(
      buildMaintenance({ enabled: true, message: "b" }, on, NOW).since,
    ).toBe("earlier");
  });

  it("keeps the message when none is sent, and clears the time when off", () => {
    const on = { enabled: true, message: "a", since: "earlier" };
    expect(buildMaintenance({ enabled: false }, on, NOW)).toEqual({
      enabled: false,
      message: "a",
      since: null,
    });
  });

  it.each([undefined, "true", 1, null])(
    "refuses an enabled that is not a boolean (%p)",
    (enabled) => {
      expect(() => buildMaintenance({ enabled }, off, NOW)).toThrow(
        "enabled must be true or false",
      );
    },
  );

  it("refuses a message that is not a text or too long", () => {
    expect(() =>
      buildMaintenance({ enabled: true, message: 3 }, off, NOW),
    ).toThrow("message must be a text");
    expect(() =>
      buildMaintenance(
        {
          enabled: true,
          message: "x".repeat(MAINTENANCE_MESSAGE_MAX_LENGTH + 1),
        },
        off,
        NOW,
      ),
    ).toThrow("too long");
  });
});
