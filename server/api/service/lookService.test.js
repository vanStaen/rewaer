import { lookService } from "./lookService.js";
import { Look } from "../../models/Look.js";
import { notificationService } from "./notificationService.js";

jest.mock("../../models/User.js", () => ({ User: {} }));
jest.mock("../../models/Look.js", () => ({ Look: jest.fn() }));
jest.mock("./notificationService.js", () => ({
  notificationService: { createNotificationBasic: jest.fn() },
}));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));
jest.mock("../../lib/elementAccess.js", () => ({}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({}));
jest.mock("../../lib/visibleUser.js", () => ({}));
jest.mock("../../lib/privateSharing.js", () => ({}));

describe("lookService.addLook", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Look.mockImplementation((fields) => ({
      save: async () => ({ id: 9, ...fields }),
    }));
  });

  it("tells the friends and followers about a public look", async () => {
    await lookService.addLook(2, { title: "Sunday", items: [3] });
    expect(notificationService.createNotificationBasic).toHaveBeenCalledWith(
      2,
      null,
      5,
      9,
    );
  });

  it("keeps a private look to oneself", async () => {
    await lookService.addLook(2, {
      title: "Sunday",
      items: [3],
      private: true,
    });
    expect(notificationService.createNotificationBasic).not.toHaveBeenCalled();
  });
});
