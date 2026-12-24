import { Op } from "sequelize";
import { searchService } from "./searchService.js";
import { Item } from "../../models/Item.js";
import { Look } from "../../models/Look.js";
import { User } from "../../models/User.js";
import { Inspiration } from "../../models/Inspiration.js";
import { InspirationComment } from "../../models/InspirationComment.js";
import { moderationService } from "./moderationService.js";
import { usersHidingFrom } from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: { findAll: jest.fn() } }));
jest.mock("../../models/Item.js", () => ({ Item: { findAll: jest.fn() } }));
jest.mock("../../models/Look.js", () => ({ Look: { findAll: jest.fn() } }));
jest.mock("../../models/Inspiration.js", () => ({
  Inspiration: { findAll: jest.fn() },
}));
jest.mock("../../models/InspirationComment.js", () => ({
  InspirationComment: { findAll: jest.fn() },
}));
jest.mock("./moderationService.js", () => ({
  moderationService: { getBlockedBetweenIds: jest.fn() },
}));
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
  INVISIBLE_EVERYWHERE: "invisibleEverywhere",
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

describe("searchService: finding users", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findAll.mockResolvedValue([]);
    usersHidingFrom.mockResolvedValue([]);
  });

  it("leaves out the users who are invisible to the viewer", async () => {
    usersHidingFrom.mockResolvedValue([5, 6]);
    await searchService.searchUsersAll("lykke", VIEWER);
    expect(usersHidingFrom).toHaveBeenCalledWith(
      ["invisibleEverywhere"],
      VIEWER,
    );
    expect(User.findAll.mock.calls[0][0].where.id).toEqual({
      [Op.notIn]: [5, 6],
    });
  });

  const conditionsOf = () => User.findAll.mock.calls[0][0].where[Op.or];

  it("finds a user name written with spaces", async () => {
    await searchService.searchUsersAll("tt lykke");
    expect(conditionsOf()).toContainEqual({
      userName: { [Op.iLike]: "%ttlykke%" },
    });
  });

  it("finds a user name starting with the words, spaces left out", async () => {
    await searchService.searchUsersStartingWith("tt  lykke");
    expect(conditionsOf()).toContainEqual({
      userName: { [Op.iLike]: "ttlykke%" },
    });
  });

  it("finds users whose names match every word", async () => {
    await searchService.searchUsersAll("clément staen");
    const everyWord = conditionsOf().find((condition) => condition[Op.and]);
    expect(everyWord[Op.and]).toEqual(
      ["clément", "staen"].map((word) => ({
        [Op.or]: ["userName", "firstName", "lastName"].map((field) => ({
          [field]: { [Op.iLike]: `%${word}%` },
        })),
      })),
    );
  });

  it("searches a single word in the names only", async () => {
    await searchService.searchUsersAll("lykke");
    expect(conditionsOf()).toEqual(
      ["userName", "firstName", "lastName"].map((field) => ({
        [field]: { [Op.iLike]: "%lykke%" },
      })),
    );
  });
});

describe("searchService: finding inspirations", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usersHidingFrom.mockResolvedValue([]);
    moderationService.getBlockedBetweenIds.mockResolvedValue([]);
    Item.findAll.mockResolvedValue([]);
    Look.findAll.mockResolvedValue([]);
    InspirationComment.findAll.mockResolvedValue([]);
    Inspiration.findAll.mockResolvedValue([]);
  });

  const queryOf = () => Inspiration.findAll.mock.calls[0][0];
  const matchesOf = () => queryOf().where[Op.and][0][Op.or];

  it("searches the note only when no comment or tag matches", async () => {
    await searchService.searchInspirationsAll("red", VIEWER);
    expect(matchesOf()).toEqual([{ text: { [Op.iLike]: "%red%" } }]);
  });

  it("finds the words and hashtags starting with the text", async () => {
    await searchService.searchInspirationsStartingWith("red", VIEWER);
    expect(matchesOf()[0].text[Op.or]).toEqual(
      ["red%", "% red%", "%\nred%", "%#red%"].map((pattern) => ({
        [Op.iLike]: pattern,
      })),
    );
  });

  it("finds inspirations by their comments and tags, and tells which", async () => {
    InspirationComment.findAll.mockResolvedValue([
      { inspirationId: 10, text: "So red" },
      { inspirationId: 10, text: "Red again" },
    ]);
    Item.findAll.mockResolvedValue([
      { id: 3, title: "Red bag", brand: "Acme" },
    ]);
    Look.findAll.mockResolvedValue([{ id: 4, title: "Red party" }]);
    Inspiration.findAll.mockResolvedValue([
      { id: 11, text: null, items: [3, 99], looks: [4] },
      { id: 10, text: null, items: [], looks: null },
    ]);
    const found = await searchService.searchInspirationsAll("red", VIEWER);
    expect(matchesOf().slice(1)).toEqual([
      { id: [10] },
      { items: { [Op.overlap]: [3] } },
      { looks: { [Op.overlap]: [4] } },
    ]);
    // Never the ids of the linked elements: some may be private
    expect(found).toEqual([
      {
        id: 11,
        text: null,
        matchedTags: ["Red bag · Acme", "Red party"],
        matchedComment: null,
      },
      { id: 10, text: null, matchedTags: [], matchedComment: "So red" },
    ]);
  });

  it("only finds the public ones of visible owners, and one's own", async () => {
    usersHidingFrom.mockResolvedValue([5]);
    moderationService.getBlockedBetweenIds.mockResolvedValue([6]);
    await searchService.searchInspirationsAll("red", VIEWER);
    expect(usersHidingFrom).toHaveBeenCalledWith(
      ["hideProfilToStrangers"],
      VIEWER,
    );
    expect(visibilityOf(Inspiration)[Op.or]).toEqual([
      { private: false, userId: { [Op.notIn]: [5, 6] } },
      { userId: VIEWER },
    ]);
    expect(queryOf().include.where).toEqual({ archived: { [Op.not]: true } });
  });

  it("never gives away the private items and looks of others", async () => {
    await searchService.searchInspirationsAll("red", VIEWER);
    [Item, Look].forEach((model) =>
      expect(visibilityOf(model)[Op.or]).toEqual([
        { private: false, active: true },
        { userId: VIEWER },
      ]),
    );
  });
});
