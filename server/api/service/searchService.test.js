import { Op } from "sequelize";
import { searchService } from "./searchService.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { usersHidingFrom } from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: { findAll: jest.fn() } }));
jest.mock("../../models/Item.js", () => ({ Item: { findAll: jest.fn() } }));
jest.mock("../../models/Look.js", () => ({ Look: { findAll: jest.fn() } }));
jest.mock("../../lib/attachLookRepostCounts.js", () => ({
  attachLookRepostCounts: jest.fn(),
}));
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
    const columns = Look.findAll.mock.calls[0][0].attributes;
    expect(columns).not.toContain("stylistNote");
    expect(columns).not.toContain("stylistId");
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

describe("searchService: the private fields of other users", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usersHidingFrom.mockResolvedValue([]);
    Item.findAll.mockResolvedValue([]);
    Look.findAll.mockResolvedValue([]);
  });

  it("only reads the columns the results show", async () => {
    await searchService.searchItemsAll("red", VIEWER);
    await searchService.searchLooksAll("red", VIEWER);
    const itemColumns = Item.findAll.mock.calls[0][0].attributes;
    const lookColumns = Look.findAll.mock.calls[0][0].attributes;
    ["notes", "location", "link", "originalMediaId", "material"].forEach(
      (column) => expect(itemColumns).not.toContain(column),
    );
    expect(lookColumns).not.toContain("originalMediaId");
    expect(itemColumns).toEqual(
      expect.arrayContaining(["id", "title", "mediaId", "brand", "userId"]),
    );
  });

  it("only tells others whether an item is shared with them", async () => {
    Item.findAll.mockResolvedValue([
      // Shared with the viewer and others
      { id: 1, userId: 5, sharedWith: [3, VIEWER, 4] },
      // Shared with others only (found as public)
      { id: 2, userId: 5, sharedWith: [3] },
      // The viewer's own item: they know who they shared it with
      { id: 3, userId: VIEWER, sharedWith: [3, 4] },
    ]);
    const items = await searchService.searchItemsAll("red", VIEWER);
    expect(items.map((item) => item.sharedWith)).toEqual([
      [VIEWER],
      [],
      [3, 4],
    ]);
  });
});
