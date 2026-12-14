import {
  ProfileStore,
  PROFILE_CACHE_SIZE,
  PROFILE_ELEMENTS_MAX_LIMIT,
} from "./profileStore.js";
import { getProfileElements, getProfileInfo } from "./getProfileInfo.js";
import { userStore } from "@stores/userStore/userStore.js";

jest.mock("./getProfileInfo.js", () => ({
  getProfileInfo: jest.fn(),
  getProfileElements: jest.fn(),
}));
jest.mock("@stores/userStore/userStore.js", () => ({
  userStore: { id: 1 },
}));

const looks = (from, count) =>
  Array.from({ length: count }, (_, index) => ({ id: String(from + index) }));

const profile = (overrides = {}) => ({
  id: "2",
  userName: "jdoe",
  firstName: "John",
  friends: [{ id: "3" }],
  followers: [],
  followed: [],
  looks: looks(100, 12),
  looksCount: 30,
  items: [{ id: "20" }],
  itemsCount: 1,
  profilSettings: '{"showLastName":true}',
  lastActive: "1700000000000",
  ...overrides,
});

/** A promise to resolve by hand */
const deferred = () => {
  let settle;
  const promise = new Promise((resolve) => {
    settle = resolve;
  });
  return { promise, resolve: settle };
};

describe("ProfileStore", () => {
  let store;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    userStore.id = 1;
    store = new ProfileStore();
  });

  it("loads the profile with a single request", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    expect(getProfileInfo).toHaveBeenCalledTimes(1);
    expect(getProfileElements).not.toHaveBeenCalled();
    expect(store).toMatchObject({
      isLoading: false,
      error: null,
      id: 2,
      firstName: "John",
      looksCount: 30,
      itemsCount: 1,
      profilSettings: { showLastName: true },
    });
    expect(store.friends).toEqual([{ id: "3" }]);
    expect(store.looks).toHaveLength(12);
  });

  it("asks once for a profile the page asks for twice", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await Promise.all([
      store.fetchProfileData("jdoe"),
      store.fetchProfileData("jdoe"),
    ]);
    expect(getProfileInfo).toHaveBeenCalledTimes(1);
  });

  it("always asks again to refresh the profile", async () => {
    getProfileInfo.mockResolvedValue(profile());
    await Promise.all([
      store.fetchProfileData("jdoe"),
      store.fetchProfileData("jdoe", false),
    ]);
    expect(getProfileInfo).toHaveBeenCalledTimes(2);
  });

  it("shows a profile seen before at once, then refreshes it", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    getProfileInfo.mockResolvedValueOnce(profile({ id: "5", userName: "ann" }));
    await store.fetchProfileData("ann");

    const refresh = deferred();
    getProfileInfo.mockReturnValueOnce(refresh.promise);
    const request = store.fetchProfileData("jdoe");
    // From the cache, before the answer
    expect(store.isLoading).toBe(false);
    expect(store.id).toBe(2);
    refresh.resolve(profile({ firstName: "Johnny" }));
    await request;
    expect(store.firstName).toBe("Johnny");
  });

  it("does not show the profiles another viewer saw", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    getProfileInfo.mockResolvedValueOnce(profile({ id: "5", userName: "ann" }));
    await store.fetchProfileData("ann");
    userStore.id = 7;
    getProfileInfo.mockReturnValueOnce(new Promise(() => {}));
    store.fetchProfileData("jdoe");
    expect(store.isLoading).toBe(true);
  });

  it("keeps only the last profiles", async () => {
    for (let index = 0; index <= PROFILE_CACHE_SIZE; index++) {
      getProfileInfo.mockResolvedValueOnce(
        profile({ id: String(index), userName: `user${index}` }),
      );
      await store.fetchProfileData(`user${index}`);
    }
    expect(store.cache.size).toBe(PROFILE_CACHE_SIZE);
    expect(store.cache.has("1:user0")).toBe(false);
  });

  it("drops the answer to an older request", async () => {
    const first = deferred();
    getProfileInfo.mockReturnValueOnce(first.promise);
    const firstRequest = store.fetchProfileData("jdoe");
    getProfileInfo.mockResolvedValueOnce(profile({ id: "5", userName: "ann" }));
    await store.fetchProfileData("ann");
    first.resolve(profile());
    await firstRequest;
    expect(store.id).toBe(5);
    expect(store.userName).toBe("ann");
  });

  it("shows the error when nothing else can be shown", async () => {
    getProfileInfo.mockRejectedValueOnce(new Error("Server error"));
    await store.fetchProfileData("jdoe");
    expect(store.error).not.toBeNull();
  });

  it("keeps a profile shown when refreshing it fails", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    getProfileInfo.mockRejectedValueOnce(new Error("Server error"));
    await store.fetchProfileData("jdoe", false);
    expect(store.error).toBeNull();
    expect(store.id).toBe(2);
  });

  it("loads the looks of the next pages, without duplicates", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    getProfileElements.mockResolvedValueOnce({
      // The first look of the page was already there
      elements: looks(111, 13),
      total: 30,
    });
    await store.loadElements("looks", 24);
    expect(getProfileElements).toHaveBeenCalledWith("jdoe", "looks", 12, 12);
    expect(store.looks).toHaveLength(24);
    expect(store.elementsLoading.looks).toBe(false);
  });

  it("loads many looks a limited number at a time", async () => {
    const total = 12 + PROFILE_ELEMENTS_MAX_LIMIT + 50;
    getProfileInfo.mockResolvedValueOnce(profile({ looksCount: total }));
    await store.fetchProfileData("jdoe");
    getProfileElements
      .mockResolvedValueOnce({
        elements: looks(112, PROFILE_ELEMENTS_MAX_LIMIT),
        total,
      })
      .mockResolvedValueOnce({ elements: looks(312, 50), total });
    await store.loadElements("looks", total);
    expect(getProfileElements.mock.calls).toEqual([
      ["jdoe", "looks", 12, PROFILE_ELEMENTS_MAX_LIMIT],
      ["jdoe", "looks", 12 + PROFILE_ELEMENTS_MAX_LIMIT, 50],
    ]);
    expect(store.looks).toHaveLength(total);
  });

  it("stops when the API has no more looks", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    getProfileElements.mockResolvedValueOnce({ elements: [], total: 12 });
    await store.loadElements("looks", 30);
    expect(getProfileElements).toHaveBeenCalledTimes(1);
    expect(store.looksCount).toBe(12);
  });

  it("loads nothing more than the total", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    await store.loadElements("items", 12);
    expect(getProfileElements).not.toHaveBeenCalled();
  });

  it("keeps the error of a page that failed to load", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    getProfileElements.mockRejectedValueOnce(new Error("Server error"));
    await store.loadElements("looks", 24);
    expect(store.elementsError.looks).not.toBeNull();
    expect(store.elementsLoading.looks).toBe(false);
  });

  it("drops a page of another profile", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    const page = deferred();
    getProfileElements.mockReturnValueOnce(page.promise);
    const loading = store.loadElements("looks", 24);
    getProfileInfo.mockResolvedValueOnce(
      profile({ id: "5", userName: "ann", looks: [], looksCount: 0 }),
    );
    await store.fetchProfileData("ann");
    page.resolve({ elements: looks(112, 12), total: 30 });
    await loading;
    expect(store.looks).toEqual([]);
  });

  it("loads as many looks again when refreshing the profile shown", async () => {
    getProfileInfo.mockResolvedValueOnce(profile());
    await store.fetchProfileData("jdoe");
    getProfileElements.mockResolvedValueOnce({
      elements: looks(112, 12),
      total: 30,
    });
    await store.loadElements("looks", 24);

    getProfileInfo.mockResolvedValueOnce(profile());
    getProfileElements.mockResolvedValueOnce({
      elements: looks(112, 12),
      total: 30,
    });
    await store.fetchProfileData("jdoe", false);
    expect(getProfileElements).toHaveBeenLastCalledWith(
      "jdoe",
      "looks",
      12,
      12,
    );
    expect(store.looks).toHaveLength(24);
  });
});
