import { userResolver } from "./userResolver.js";
import { User } from "../../models/User.js";
import { showsPrivateToFriend } from "../../lib/privateSharing.js";

jest.mock("../../models/User.js", () => ({ User: { findOne: jest.fn() } }));
jest.mock("../../models/Item.js", () => ({ Item: "Item" }));
jest.mock("../../models/Look.js", () => ({ Look: "Look" }));
jest.mock("../../models/Honeypot.js", () => ({ Honeypot: {} }));
jest.mock("../../api/service/notificationService.js", () => ({
  notificationService: {},
}));
jest.mock("../../lib/attachItemMediaIds.js", () => ({
  attachItemMediaIds: jest.fn(),
}));
jest.mock("../../lib/privateSharing.js", () => ({
  showsPrivateToFriend: jest.fn(),
}));

const owner = { id: 1, profilSettings: '{"showPrivateToFriends":true}' };
const profile = { id: 1, looks: [], items: [] };

/** The where clauses used for the items and looks of the profile */
const includedWhere = () => {
  const { include } = User.findOne.mock.calls[1][0];
  return {
    item: include.find((i) => i.model === "Item").where,
    look: include.find((i) => i.model === "Look").where,
  };
};

describe.each([
  ["getProfileByName", { userName: "owner" }, { userName: "owner" }],
  ["getProfileById", { id: 1 }, { id: 1 }],
])("%s", (query, args, where) => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne.mockResolvedValueOnce(owner).mockResolvedValueOnce(profile);
  });

  it("hides private looks and items from strangers", async () => {
    showsPrivateToFriend.mockResolvedValue(false);
    await expect(
      userResolver[query](args, { isAuth: true, userId: 2 }),
    ).resolves.toBe(profile);
    expect(User.findOne.mock.calls[0][0].where).toEqual(where);
    expect(showsPrivateToFriend).toHaveBeenCalledWith(owner, 2);
    const { item, look } = includedWhere();
    expect(item).toHaveProperty("private");
    expect(look).toHaveProperty("private");
  });

  it("shows private looks and items to friends when allowed", async () => {
    showsPrivateToFriend.mockResolvedValue(true);
    await userResolver[query](args, { isAuth: true, userId: 2 });
    const { item, look } = includedWhere();
    expect(item).toEqual({ active: true, status: "S0" });
    expect(look).toEqual({ active: true });
  });

  it("never shows private elements to visitors not logged in", async () => {
    await userResolver[query](args, { isAuth: false });
    expect(showsPrivateToFriend).not.toHaveBeenCalled();
    expect(includedWhere().look).toHaveProperty("private");
  });
});

it("returns null for an unknown profile", async () => {
  User.findOne.mockReset().mockResolvedValueOnce(null);
  await expect(
    userResolver.getProfileByName({ userName: "nobody" }, { isAuth: false }),
  ).resolves.toBeNull();
  expect(User.findOne).toHaveBeenCalledTimes(1);
});
