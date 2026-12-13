import {
  PURGE_AFTER_DAYS,
  purgeArchivedAccounts,
  scheduleArchivedAccountsPurge,
} from "./purgeArchivedAccounts.js";

jest.mock("../api/service/adminService.js", () => ({ adminService: {} }));

describe("purgeArchivedAccounts", () => {
  beforeEach(() => {
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it("deletes the accounts archived for 30 days", async () => {
    const service = {
      deleteArchivedOlderThan: jest
        .fn()
        .mockResolvedValue({ days: 30, deleted: 2, failed: [] }),
    };
    await expect(purgeArchivedAccounts(service)).resolves.toEqual({
      days: 30,
      deleted: 2,
      failed: [],
    });
    expect(PURGE_AFTER_DAYS).toBe(30);
    expect(service.deleteArchivedOlderThan).toHaveBeenCalledWith(30);
    expect(console.log).toHaveBeenCalledWith("Deleted 2 archived account(s)");
  });

  it("logs only the ids of the accounts that failed", async () => {
    const service = {
      deleteArchivedOlderThan: jest.fn().mockResolvedValue({
        days: 30,
        deleted: 0,
        failed: [{ id: 6, userName: "eve", error: "db down" }],
      }),
    };
    await purgeArchivedAccounts(service);
    expect(console.log).not.toHaveBeenCalled();
    const logged = console.error.mock.calls.flat().join(" ");
    expect(logged).toContain("6");
    expect(logged).not.toContain("eve");
  });
});

describe("scheduleArchivedAccountsPurge", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("purges at once, then at each interval", () => {
    const purge = jest.fn().mockResolvedValue({});
    scheduleArchivedAccountsPurge(purge, 1000);
    expect(purge).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(2000);
    expect(purge).toHaveBeenCalledTimes(3);
  });

  it("logs a failed run and keeps going", async () => {
    const purge = jest.fn().mockRejectedValue(new Error("db down"));
    scheduleArchivedAccountsPurge(purge, 1000);
    await Promise.resolve();
    await Promise.resolve();
    expect(console.error).toHaveBeenCalledWith(
      "Purging archived accounts failed:",
      "db down",
    );
    jest.advanceTimersByTime(1000);
    expect(purge).toHaveBeenCalledTimes(2);
  });
});
