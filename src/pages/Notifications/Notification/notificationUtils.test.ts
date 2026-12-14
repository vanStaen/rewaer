import { getNotificationLink } from "./notificationUtils";

describe("getNotificationLink", () => {
  it.each([
    [1, "/user/clem"], // friend request
    [2, "/user/clem"], // new follower
    [14, "/user/clem"], // new avatar
    [17, "/user/clem"], // friend request accepted
  ])("opens the profile for type %i", (type, expected) => {
    expect(getNotificationLink(type, "clem", 712)).toBe(expected);
  });

  it("opens a new item of another user on their profile", () => {
    expect(getNotificationLink(4, "clementvanstaen", 712)).toBe(
      "/user/clementvanstaen?item=712",
    );
  });

  it("opens a new look of another user on their profile", () => {
    expect(getNotificationLink(5, "clementvanstaen", 98)).toBe(
      "/user/clementvanstaen?look=98",
    );
  });

  it("opens a repost of our inspiration on the profile of that user", () => {
    expect(getNotificationLink(19, "clementvanstaen", 33)).toBe(
      "/user/clementvanstaen?inspiration=33",
    );
  });

  it("opens the inspiration our saved look became, on the profile of that user", () => {
    expect(getNotificationLink(21, "clementvanstaen", 34)).toBe(
      "/user/clementvanstaen?inspiration=34",
    );
  });

  it("keeps the detail page for an item shared with us", () => {
    expect(getNotificationLink(6, "clem", 712)).toBe("/item/712");
  });

  it.each([
    [12, "/item/712"],
    [15, "/item/712"],
    [13, "/look/712"],
    [16, "/look/712"],
  ])("opens our own liked / disliked element for type %i", (type, path) => {
    expect(getNotificationLink(type, "clem", 712)).toBe(path);
  });

  it("opens the detail page of an item given to us, now ours", () => {
    expect(getNotificationLink(22, "clem", 712)).toBe("/item/712");
  });

  it("opens our profile to validate a look created for us", () => {
    expect(getNotificationLink(8, "clem", 5)).toBe("/profile");
  });

  it("opens the look we created, once accepted, on the profile of its owner", () => {
    expect(getNotificationLink(20, "theresa", 42)).toBe(
      "/user/theresa?look=42",
    );
  });

  it("opens the profile of the owner of the look we created, made private", () => {
    expect(getNotificationLink(20, "theresa", 0)).toBe("/user/theresa");
  });

  it("opens an inspiration added to our moodboard in its viewer", () => {
    expect(getNotificationLink(18, "clem", 33)).toBe(
      "/moodboard?inspiration=33",
    );
  });

  it("encodes the user name", () => {
    expect(getNotificationLink(4, "a b", 1)).toBe("/user/a%20b?item=1");
  });

  it("has no link for unknown types", () => {
    expect(getNotificationLink(0, "clem", 1)).toBeNull();
  });
});
