import { Op } from "sequelize";
import { searchService } from "./searchService.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { usersHidingFrom } from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: { findAll: jest.fn() } }));
jest.mock("../../models/Item.js", () => ({ Item: { findAll: jest.fn() } }));
jest.mock("../../models/Look.js", () => ({ Look: { findAll: jest.fn() } }));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn((looks) => Promise.resolve(looks)),
}));
jest.mock("../../lib/privateSharing.js", () => ({
  HIDE_ITEMS_FROM_SEARCH: "hideItemsToStrangers",
  HIDE_LOOKS_FROM_SEARCH: "hideLooksToStrangers",
  HIDE_PROFILE_TO_STRANGERS: "hideProfilToStrangers",
  usersHidingFrom: jest.fn(),
}));

const VIEWER = 2;

/** The condition on the visibility of the elements found */
const visibilityOf = (model) => model.findAll.mock.calls[0][0].where[Op.and][1];

describe("searchService: owners hiding their elements", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Item.findAll.mockResolvedValue([]);
    Look.findAll.mockResolvedValue([]);
  });

  it("leaves out the looks of the users hiding them from the viewer", async () => {
    usersHidingFrom.mockResolvedValue([5, 6]);
    await searchService.searchLooksAll("red", VIEWER);
    expect(usersHidingFrom).toHaveBeenCalledWith(
      ["hideLooksToStrangers", "hideProfilToStrangers"],
      VIEWER,
    );
    const [publicLooks, ownLooks] = visibilityOf(Look)[Op.or];
    expect(publicLooks).toEqual({
      private: false,
      active: true,
      userId: { [Op.notIn]: [5, 6] },
    });
    // The own looks of the viewer are always found
    expect(ownLooks).toEqual({ userId: VIEWER });
  });

  it("never sends the note a stylist left the owner of a look", async () => {
    usersHidingFrom.mockResolvedValue([]);
    await searchService.searchLooksAll("red", VIEWER);
    expect(Look.findAll.mock.calls[0][0].attributes).toEqual({
      exclude: ["stylistNote", "stylistId"],
    });
  });

  it("leaves out the items of the users hiding them from the viewer", async () => {
    usersHidingFrom.mockResolvedValue([5]);
    await searchService.searchItemsStartingWith("red", VIEWER);
    expect(usersHidingFrom).toHaveBeenCalledWith(
      ["hideItemsToStrangers", "hideProfilToStrangers"],
      VIEWER,
    );
    const [publicItems, ownItems, sharedItems] = visibilityOf(Item)[Op.or];
    expect(publicItems.userId).toEqual({ [Op.notIn]: [5] });
    expect(ownItems).toEqual({ userId: VIEWER });
    // Items shared with the viewer are still found
    expect(sharedItems).toEqual({ sharedWith: { [Op.contains]: [VIEWER] } });
  });

  it("finds all public elements when nobody hides them", async () => {
    usersHidingFrom.mockResolvedValue([]);
    await searchService.searchLooksStartingWith("red", VIEWER);
    expect(visibilityOf(Look)[Op.or][0]).toEqual({
      private: false,
      active: true,
    });
  });
});
