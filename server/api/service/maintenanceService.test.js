import { maintenanceService } from "./maintenanceService.js";
import { Appsetting } from "../../models/Appsetting.js";

jest.mock("../../models/Appsetting.js", () => ({
  Appsetting: { findOne: jest.fn(), upsert: jest.fn() },
}));

describe("maintenanceService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    maintenanceService.resetCache();
  });

  it("is off when nothing is stored", async () => {
    Appsetting.findOne.mockResolvedValue(null);
    expect(await maintenanceService.get()).toEqual({
      enabled: false,
      message: "",
      since: null,
    });
  });

  it("caches the state between requests", async () => {
    Appsetting.findOne.mockResolvedValue({
      value: JSON.stringify({ enabled: true, message: "", since: "x" }),
    });
    await maintenanceService.get();
    expect((await maintenanceService.get()).enabled).toBe(true);
    expect(Appsetting.findOne).toHaveBeenCalledTimes(1);
  });

  it("stays online when the database can't be read", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    Appsetting.findOne.mockRejectedValue(new Error("down"));
    expect((await maintenanceService.get()).enabled).toBe(false);
    console.error.mockRestore();
  });

  it("stores the new state, and serves it at once", async () => {
    Appsetting.findOne.mockResolvedValue(null);
    const state = await maintenanceService.set({
      enabled: true,
      message: "Back soon",
    });
    expect(state).toEqual(
      expect.objectContaining({ enabled: true, message: "Back soon" }),
    );
    expect(Appsetting.upsert).toHaveBeenCalledWith({
      key: "maintenance",
      value: JSON.stringify(state),
    });
    expect(await maintenanceService.get()).toBe(state);
  });

  it("refuses an invalid change without storing it", async () => {
    Appsetting.findOne.mockResolvedValue(null);
    await expect(maintenanceService.set({ enabled: "yes" })).rejects.toThrow();
    expect(Appsetting.upsert).not.toHaveBeenCalled();
  });
});
