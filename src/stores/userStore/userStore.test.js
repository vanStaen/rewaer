import { UserStore, WARDROBE_CHOSEN } from "./userStore";
import { updateSettings } from "./userApi.ts";
import { getUserInfo } from "./getUserInfo.js";
import { getPending } from "./getPending.js";
import { getFriendRequests } from "./getFriendRequests.js";

jest.mock("./getUserInfo.js", () => ({ getUserInfo: jest.fn() }));
jest.mock("./getPending.js", () => ({ getPending: jest.fn() }));
jest.mock("./getFriendRequests.js", () => ({ getFriendRequests: jest.fn() }));
jest.mock("./userApi.ts", () => ({ updateSettings: jest.fn() }));
jest.mock("../../helpers/moderationApi.ts", () => ({
  getBlockedUsers: jest.fn(() => Promise.resolve([])),
}));

const userData = {
  id: "7",
  userName: "jdoe",
  friends: [
    { id: "2", userName: "anna" },
    { id: "3", userName: "bob" },
  ],
  followers: [],
  followed: [],
  emailSettings: '{"a":1}',
  profilSettings: '{"b":2}',
};

describe("UserStore.fetchUserData", () => {
  beforeEach(() => jest.clearAllMocks());

  it("leaves the pending friend requests out of the friends", async () => {
    getUserInfo.mockResolvedValue(userData);
    getPending.mockResolvedValue([{ friendId: 3 }]);
    const store = new UserStore();
    await store.fetchUserData();
    expect(store.id).toBe(7);
    expect(store.friends.map((friend) => friend.userName)).toEqual(["anna"]);
    expect(store.friendsPending).toEqual([{ friendId: 3 }]);
  });

  it("still loads the user when the pending requests cannot be fetched", async () => {
    getUserInfo.mockResolvedValue(userData);
    getPending.mockResolvedValue(null);
    const store = new UserStore();
    await store.fetchUserData();
    expect(store.id).toBe(7);
    expect(store.userName).toBe("jdoe");
    expect(store.friends).toHaveLength(2);
    expect(store.friendsPending).toEqual([]);
    expect(store.isLoading).toBe(false);
  });

  it("loads the friend requests other users sent", async () => {
    getUserInfo.mockResolvedValue(userData);
    getPending.mockResolvedValue([]);
    getFriendRequests.mockResolvedValue([{ userId: 9, friendId: 7 }]);
    const store = new UserStore();
    await store.fetchUserData();
    expect(store.friendRequests).toEqual([{ userId: 9, friendId: 7 }]);
  });

  it("still loads the user when the received requests cannot be fetched", async () => {
    getUserInfo.mockResolvedValue(userData);
    getPending.mockResolvedValue([]);
    getFriendRequests.mockResolvedValue(null);
    const store = new UserStore();
    await store.fetchUserData();
    expect(store.id).toBe(7);
    expect(store.friendRequests).toEqual([]);
  });

  it("asks a new user (no saved settings yet) to choose their wardrobe", async () => {
    getUserInfo.mockResolvedValue({
      ...userData,
      emailSettings: "{}",
      profilSettings: "{}",
    });
    getPending.mockResolvedValue([]);
    const store = new UserStore();
    await store.fetchUserData();
    expect(store.profilSettings[WARDROBE_CHOSEN]).toBe(false);
    expect(updateSettings).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({ [WARDROBE_CHOSEN]: false }),
    );
  });

  it("does not ask a user whose settings were saved before", async () => {
    getUserInfo.mockResolvedValue(userData);
    getPending.mockResolvedValue([]);
    const store = new UserStore();
    await store.fetchUserData();
    expect(store.profilSettings[WARDROBE_CHOSEN]).toBeUndefined();
    expect(updateSettings).not.toHaveBeenCalled();
  });
});
