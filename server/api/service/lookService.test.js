import { lookService } from "./lookService.js";
import { Look } from "../../models/Look.js";
import { User } from "../../models/User.js";
import { notificationService } from "./notificationService.js";

jest.mock("../../models/User.js", () => ({ User: { findAll: jest.fn() } }));
jest.mock("../../models/Look.js", () => {
  const Look = jest.fn();
  Look.findAll = jest.fn();
  return { Look };
});
jest.mock("./notificationService.js", () => ({
  notificationService: { createNotificationBasic: jest.fn() },
}));
jest.mock("../../lib/S3/deleteFileFromS3.js", () => ({
  deleteFileFromS3: jest.fn(),
}));
jest.mock("../../lib/elementAccess.js", () => ({}));
jest.mock("../../lib/attachLookRepostCounts.js", () => ({
  attachLookRepostCounts: jest.fn(),
}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn(),
}));
jest.mock("../../lib/visibleUser.js", () => ({}));
jest.mock("../../lib/privateSharing.js", () => ({}));

/** A look row, as Sequelize returns it */
const row = (fields) => {
  const data = { ...fields };
  return {
    ...data,
    get: () => data,
    setDataValue: (key, value) => {
      data[key] = value;
    },
  };
};

describe("lookService.getLooks", () => {
  it("tells which looks were created by another user, and who", async () => {
    Look.findAll.mockResolvedValue([
      row({ id: 1, title: "Mine", originalMediaId: "a", stylistId: null }),
      row({ id: 2, title: "Styled", originalMediaId: "b", stylistId: 7 }),
      row({ id: 3, title: "Gone", originalMediaId: "c", stylistId: 8 }),
    ]);
    User.findAll.mockResolvedValue([{ id: 7, userName: "clem", avatar: null }]);

    const looks = await lookService.getLooks(2);

    expect(User.findAll).toHaveBeenCalledWith({
      where: { id: [7, 8] },
      attributes: ["id", "userName", "avatar"],
    });
    expect(looks[0].stylist).toBeUndefined();
    expect(looks[1].stylist).toEqual({
      id: "7",
      userName: "clem",
      avatar: null,
    });
    // The account of the stylist was deleted in the meantime
    expect(looks[2].stylist).toBeNull();
  });
});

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

  it("remembers who styled the look and their note, only from the server", async () => {
    await lookService.addLook(
      2,
      { title: "Sunday", items: [3], stylistId: 99, stylistNote: "Fake" },
      { stylistId: 7, stylistNote: "With fishnets please" },
    );
    expect(Look).toHaveBeenCalledWith(
      expect.objectContaining({
        stylistId: 7,
        stylistNote: "With fishnets please",
      }),
    );
    await lookService.addLook(2, {
      title: "Sunday",
      items: [3],
      stylistId: 99,
      stylistNote: "Fake",
    });
    expect(Look).toHaveBeenLastCalledWith(
      expect.objectContaining({ stylistId: null, stylistNote: null }),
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
