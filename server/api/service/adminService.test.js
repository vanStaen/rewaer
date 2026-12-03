import { adminService, AdminError } from "./adminService.js";
import { User } from "../../models/User.js";

jest.mock("../../models/User.js", () => ({ User: { update: jest.fn() } }));
jest.mock("../../models/Item.js", () => ({ Item: {} }));
jest.mock("../../models/Look.js", () => ({ Look: {} }));
jest.mock("../../models/Usersfriend.js", () => ({ Usersfriend: {} }));
jest.mock("../../models/Usersfollower.js", () => ({ Usersfollower: {} }));
jest.mock("../../models/Notification.js", () => ({ Notification: {} }));
jest.mock("../../models/Honeypot.js", () => ({ Honeypot: {} }));

describe("adminService.setArchived", () => {
  beforeEach(() => User.update.mockReset());

  it("archives a user", async () => {
    User.update.mockResolvedValue([1]);
    await expect(adminService.setArchived(5, true)).resolves.toEqual({
      id: 5,
      archived: true,
    });
    expect(User.update).toHaveBeenCalledWith(
      { archived: true },
      { where: { id: 5 } },
    );
  });

  it("restores a user", async () => {
    User.update.mockResolvedValue([1]);
    await adminService.setArchived(5, false);
    expect(User.update).toHaveBeenCalledWith(
      { archived: false },
      { where: { id: 5 } },
    );
  });

  it("never archives the admin", async () => {
    await expect(adminService.setArchived(1, true)).rejects.toMatchObject({
      status: 400,
    });
    expect(User.update).not.toHaveBeenCalled();
  });

  it.each([
    [NaN, true],
    [-3, true],
    [5, "yes"],
    [5, undefined],
  ])("rejects invalid input (%p, %p)", async (id, archived) => {
    await expect(adminService.setArchived(id, archived)).rejects.toBeInstanceOf(
      AdminError,
    );
    expect(User.update).not.toHaveBeenCalled();
  });

  it("answers 404 for an unknown user", async () => {
    User.update.mockResolvedValue([0]);
    await expect(adminService.setArchived(999, true)).rejects.toMatchObject({
      status: 404,
    });
  });
});
