import {
  lookSuggestionService,
  parseSuggestionInput,
  NOTIFICATION_LOOK_SUGGESTED,
  NOTIFICATION_LOOK_SUGGESTION_ACCEPTED,
} from "./lookSuggestionService.js";
import { Item } from "../../models/Item.js";
import { Suggestedlook } from "../../models/Suggestedlook.js";
import { lookService } from "./lookService.js";
import { notificationService } from "./notificationService.js";
import { findVisibleUser } from "../../lib/visibleUser.js";
import {
  acceptsFromVisitor,
  privateVisibility,
} from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: {} }));
jest.mock("../../models/Item.js", () => ({ Item: { findAll: jest.fn() } }));
jest.mock("../../models/Suggestedlook.js", () => ({
  Suggestedlook: {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    count: jest.fn(),
  },
}));
jest.mock("./lookService.js", () => ({
  lookService: { addLook: jest.fn() },
}));
jest.mock("./notificationService.js", () => ({
  notificationService: {
    createNotificationSingle: jest.fn(),
    deleteNotificationOfType: jest.fn(),
  },
}));
jest.mock("../../lib/visibleUser.js", () => ({ findVisibleUser: jest.fn() }));
jest.mock("../../lib/privateSharing.js", () => ({
  LOOKS_FROM_FRIENDS_ONLY: "looksFromFriendsOnly",
  acceptsFromVisitor: jest.fn(),
  privateVisibility: jest.fn(),
}));

const OWNER = { id: 2, userName: "theresa", profilSettings: "{}" };
const items = (...ids) =>
  ids.map((id) => ({ id, title: `Item ${id}`, mediaId: `2/${id}.jpg` }));

describe("parseSuggestionInput", () => {
  it("trims the title and removes the duplicate items", () => {
    expect(
      parseSuggestionInput({ title: "  Sunday  ", items: [3, "4", 3] }),
    ).toEqual({
      title: "Sunday",
      items: [3, 4],
      category: null,
      season: null,
      note: null,
    });
  });

  it("keeps the category, season and trimmed note", () => {
    expect(
      parseSuggestionInput({
        title: "Sunday",
        items: [3],
        category: "L1",
        season: "S1",
        note: "  Try it with sneakers  ",
      }),
    ).toMatchObject({
      category: "L1",
      season: "S1",
      note: "Try it with sneakers",
    });
  });

  it.each([
    [{ title: "", items: [1] }],
    [{ title: "Look", items: [] }],
    [{ title: "Look" }],
    [{ title: "Look", items: ["x"] }],
    [{ title: "a".repeat(121), items: [1] }],
    [{ title: "Look", items: [1], note: "a".repeat(501) }],
    [{ title: "Look", items: [1], note: 3 }],
    [{ title: "Look", items: [1], season: { $ne: null } }],
  ])("refuses %p", (input) => {
    expect(() => parseSuggestionInput(input)).toThrow();
  });
});

describe("lookSuggestionService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    findVisibleUser.mockResolvedValue(OWNER);
    acceptsFromVisitor.mockResolvedValue(true);
    privateVisibility.mockResolvedValue({ private: false });
    Suggestedlook.count.mockResolvedValue(0);
    Suggestedlook.create.mockImplementation(async (fields) => ({
      id: 5,
      createdAt: new Date(0),
      ...fields,
    }));
  });

  describe("addSuggestion", () => {
    it("creates a pending look for the user and notifies them", async () => {
      Item.findAll.mockResolvedValue(items(4, 3));
      const result = await lookSuggestionService.addSuggestion(1, {
        userName: "theresa",
        title: "Sunday",
        items: [3, 4],
        season: "S1",
        note: "For the weekend",
      });
      expect(Suggestedlook.create).toHaveBeenCalledWith({
        title: "Sunday",
        items: [3, 4],
        category: null,
        season: "S1",
        note: "For the weekend",
        status: "pending",
        userId: 2,
        stylistId: 1,
      });
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        1,
        2,
        "2/3.jpg",
        NOTIFICATION_LOOK_SUGGESTED,
        5,
      );
      expect(result).toMatchObject({ id: "5", status: "pending" });
      expect(result.items.map((item) => item.id)).toEqual(["3", "4"]);
    });

    it("refuses looks for oneself", async () => {
      await expect(
        lookSuggestionService.addSuggestion(2, {
          userName: "theresa",
          title: "Mine",
          items: [3],
        }),
      ).rejects.toMatchObject({ status: 400 });
    });

    it("refuses strangers when the user only accepts looks from friends", async () => {
      acceptsFromVisitor.mockResolvedValue(false);
      await expect(
        lookSuggestionService.addSuggestion(1, {
          userName: "theresa",
          title: "Sunday",
          items: [3],
        }),
      ).rejects.toMatchObject({ status: 403 });
      expect(Suggestedlook.create).not.toHaveBeenCalled();
    });

    it("refuses items the stylist can't see", async () => {
      Item.findAll.mockResolvedValue(items(3));
      await expect(
        lookSuggestionService.addSuggestion(1, {
          userName: "theresa",
          title: "Sunday",
          items: [3, 99],
        }),
      ).rejects.toMatchObject({ status: 400 });
      expect(Suggestedlook.create).not.toHaveBeenCalled();
    });

    it("limits the looks waiting for validation", async () => {
      Item.findAll.mockResolvedValue(items(3));
      Suggestedlook.count.mockResolvedValue(10);
      await expect(
        lookSuggestionService.addSuggestion(1, {
          userName: "theresa",
          title: "Sunday",
          items: [3],
        }),
      ).rejects.toMatchObject({ status: 429 });
    });
  });

  describe("acceptSuggestion", () => {
    it("turns the look into a look of the user and notifies the stylist", async () => {
      const update = jest.fn();
      Suggestedlook.findOne.mockResolvedValue({
        id: 5,
        title: "Sunday",
        category: "L1",
        season: "S2",
        note: "With fishnets please",
        items: [3, 4],
        stylistId: 1,
        update,
      });
      // Item 4 left the wardrobe in the meantime
      Item.findAll.mockResolvedValue(items(3));
      lookService.addLook.mockResolvedValue({ id: "42", title: "Sunday" });

      const look = await lookSuggestionService.acceptSuggestion(2, "5", {
        private: false,
      });

      expect(Suggestedlook.findOne).toHaveBeenCalledWith({
        where: { id: 5, userId: 2, status: "pending" },
      });
      // The look remembers who styled it
      expect(lookService.addLook).toHaveBeenCalledWith(
        2,
        {
          title: "Sunday",
          category: "L1",
          season: "S2",
          private: false,
          items: [3],
        },
        { stylistId: 1, stylistNote: "With fishnets please" },
      );
      expect(update).toHaveBeenCalledWith({ status: "accepted", lookId: 42 });
      expect(notificationService.deleteNotificationOfType).toHaveBeenCalledWith(
        5,
        NOTIFICATION_LOOK_SUGGESTED,
      );
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        2,
        1,
        "2/3.jpg",
        NOTIFICATION_LOOK_SUGGESTION_ACCEPTED,
        42,
      );
      expect(look).toEqual({ id: "42", title: "Sunday" });
    });

    it("keeps a private look from the stylist, who can't see it", async () => {
      Suggestedlook.findOne.mockResolvedValue({
        id: 5,
        title: "Sunday",
        items: [3],
        stylistId: 1,
        update: jest.fn(),
      });
      Item.findAll.mockResolvedValue(items(3));
      lookService.addLook.mockResolvedValue({ id: "42" });

      await lookSuggestionService.acceptSuggestion(2, "5", { private: true });

      expect(lookService.addLook).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ private: true }),
        { stylistId: 1, stylistNote: null },
      );
      // Notified, but without the look
      expect(notificationService.createNotificationSingle).toHaveBeenCalledWith(
        2,
        1,
        "2/3.jpg",
        NOTIFICATION_LOOK_SUGGESTION_ACCEPTED,
        0,
      );
    });

    it("answers not found for looks of others or already moderated", async () => {
      Suggestedlook.findOne.mockResolvedValue(null);
      await expect(
        lookSuggestionService.acceptSuggestion(2, "5"),
      ).rejects.toMatchObject({ status: 404 });
      expect(lookService.addLook).not.toHaveBeenCalled();
    });

    it("refuses when none of the items are in the wardrobe anymore", async () => {
      Suggestedlook.findOne.mockResolvedValue({
        id: 5,
        items: [3],
        update: jest.fn(),
      });
      Item.findAll.mockResolvedValue([]);
      await expect(
        lookSuggestionService.acceptSuggestion(2, "5"),
      ).rejects.toMatchObject({ status: 409 });
    });
  });

  it("declines a look", async () => {
    const update = jest.fn();
    Suggestedlook.findOne.mockResolvedValue({ id: 5, update });
    await lookSuggestionService.declineSuggestion(2, "5");
    expect(update).toHaveBeenCalledWith({ status: "declined" });
    expect(notificationService.deleteNotificationOfType).toHaveBeenCalledWith(
      5,
      NOTIFICATION_LOOK_SUGGESTED,
    );
  });
});

describe("lookSuggestionService, the looks sent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("leaves out the looks the stylist hid", async () => {
    findVisibleUser.mockResolvedValue(OWNER);
    Suggestedlook.findAll.mockResolvedValue([]);
    Item.findAll.mockResolvedValue([]);
    await lookSuggestionService.getSentSuggestions(7, "theresa");
    expect(Suggestedlook.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 2, stylistId: 7, hiddenByStylist: false },
      }),
    );
  });

  it("hides an accepted look of the stylist", async () => {
    const update = jest.fn();
    Suggestedlook.findOne.mockResolvedValue({ id: 5, update });
    await lookSuggestionService.hideSentSuggestion(7, "5");
    expect(Suggestedlook.findOne).toHaveBeenCalledWith({
      where: { id: 5, stylistId: 7, status: "accepted" },
    });
    expect(update).toHaveBeenCalledWith({ hiddenByStylist: true });
  });

  it("does not hide a look that is not an accepted one of the stylist", async () => {
    Suggestedlook.findOne.mockResolvedValue(null);
    await expect(
      lookSuggestionService.hideSentSuggestion(7, "5"),
    ).rejects.toMatchObject({ status: 404 });
  });
});
