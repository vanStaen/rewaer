import { userService } from "./userService.js";
import { User } from "../../models/User.js";

jest.mock("../../models/User.js", () => ({
  User: { update: jest.fn() },
}));
jest.mock("../../models/Item.js", () => ({ Item: {} }));
jest.mock("../../models/Look.js", () => ({ Look: {} }));
jest.mock("../../models/Inspiration.js", () => ({ Inspiration: {} }));
jest.mock("../../models/Honeypot.js", () => ({ Honeypot: {} }));
jest.mock("./mailService.js", () => ({ mailService: {} }));
jest.mock("./notificationService.js", () => ({ notificationService: {} }));
jest.mock("./pushService.js", () => ({ pushService: {} }));
jest.mock("./moderationService.js", () => ({ moderationService: {} }));
jest.mock("../../lib/attachLookRepostCounts.js", () => ({}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({}));
jest.mock("../../lib/privateSharing.js", () => ({}));

const savedFields = () => User.update.mock.calls[0][0];

describe("userService.updateUser archiving", () => {
  beforeEach(() => {
    User.update.mockReset();
    User.update.mockResolvedValue([1, { id: 5, archived: true }]);
  });

  it("stores when users archive their own account", async () => {
    await userService.updateUser(5, { archived: true });
    expect(savedFields()).toEqual({
      archived: true,
      archivedAt: expect.any(Date),
    });
  });

  it("clears the archive date when the account is reactivated", async () => {
    await userService.updateUser(5, { archived: false });
    expect(savedFields()).toEqual({ archived: false, archivedAt: null });
  });

  it("never archives on a value that is not true", async () => {
    await userService.updateUser(5, { archived: "yes" });
    expect(savedFields()).toEqual({ archived: false, archivedAt: null });
  });

  it("leaves the archive date alone when archived is not sent", async () => {
    await userService.updateUser(5, { language: "fr" });
    expect(savedFields()).toEqual({ language: "fr" });
  });
});
