import {
  backupDeadline,
  backupIfOutdated,
  scheduleAutoBackup,
} from "./autoBackup.js";

jest.mock("../api/service/backupService.js", () => ({ backupService: {} }));

const NOW = new Date("2026-12-20T12:00:00Z");

const serviceWith = (backups) => ({
  list: jest.fn().mockResolvedValue(backups),
  create: jest.fn().mockResolvedValue({
    key: "rewaer/2026-12-20T12:00:00.000Z.json",
    createdAt: NOW.toISOString(),
    rows: 10,
  }),
});

describe("backupDeadline", () => {
  it("is three months before now", () => {
    expect(backupDeadline(NOW).toISOString()).toBe("2026-09-20T12:00:00.000Z");
  });
});

describe("backupIfOutdated", () => {
  beforeEach(() => jest.spyOn(console, "log").mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it("backs up when there is no backup yet", async () => {
    const service = serviceWith([]);
    await expect(backupIfOutdated(service, NOW)).resolves.toMatchObject({
      key: "rewaer/2026-12-20T12:00:00.000Z.json",
    });
    expect(service.create).toHaveBeenCalledTimes(1);
  });

  it("backs up when the newest backup is older than three months", async () => {
    const service = serviceWith([
      { key: "rewaer/b.json", lastModified: "2026-09-19T12:00:00.000Z" },
      { key: "rewaer/a.json", lastModified: "2026-01-01T00:00:00.000Z" },
    ]);
    await backupIfOutdated(service, NOW);
    expect(service.create).toHaveBeenCalledTimes(1);
  });

  it("does nothing when the newest backup is recent enough", async () => {
    const service = serviceWith([
      { key: "rewaer/b.json", lastModified: "2026-11-01T00:00:00.000Z" },
      { key: "rewaer/a.json", lastModified: "2026-01-01T00:00:00.000Z" },
    ]);
    await expect(backupIfOutdated(service, NOW)).resolves.toBeNull();
    expect(service.create).not.toHaveBeenCalled();
  });
});

describe("scheduleAutoBackup", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("checks at once, then at each interval", () => {
    const check = jest.fn().mockResolvedValue(null);
    scheduleAutoBackup(check, 1000);
    expect(check).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(2000);
    expect(check).toHaveBeenCalledTimes(3);
  });

  it("logs a failed run and keeps going", async () => {
    const check = jest.fn().mockRejectedValue(new Error("s3 down"));
    scheduleAutoBackup(check, 1000);
    await Promise.resolve();
    await Promise.resolve();
    expect(console.error).toHaveBeenCalledWith(
      "Automatic database backup failed:",
      "s3 down",
    );
    jest.advanceTimersByTime(1000);
    expect(check).toHaveBeenCalledTimes(2);
  });
});
