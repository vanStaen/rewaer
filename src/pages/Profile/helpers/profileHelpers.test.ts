import { getDisplayName, getRelationship, parseDate } from "./profileHelpers";

describe("getRelationship", () => {
  const me = {
    friends: [{ id: "2" }],
    friendsPending: [{ friendId: 3 }],
    friendRequests: [{ userId: 5 }],
    followed: [{ id: "2" }, { id: "4" }],
  };

  it("matches ids whatever their type", () => {
    expect(getRelationship(2, me)).toEqual({
      isFriend: true,
      isPending: false,
      hasRequestedMe: false,
      isFollowed: true,
    });
    expect(getRelationship("3", me)).toEqual({
      isFriend: false,
      isPending: true,
      hasRequestedMe: false,
      isFollowed: false,
    });
  });

  it("sees a friend request the profile user sent to me", () => {
    expect(getRelationship("5", me)).toEqual({
      isFriend: false,
      isPending: false,
      hasRequestedMe: true,
      isFollowed: false,
    });
  });

  it("handles missing lists and ids", () => {
    expect(getRelationship(null, {})).toEqual({
      isFriend: false,
      isPending: false,
      hasRequestedMe: false,
      isFollowed: false,
    });
  });
});

describe("getDisplayName", () => {
  it("shows the last name only when allowed", () => {
    const profile = { userName: "jdoe", firstName: "John", lastName: "Doe" };
    expect(getDisplayName(profile)).toBe("John");
    expect(getDisplayName({ ...profile, showLastName: true })).toBe("John Doe");
  });

  it("falls back to the username", () => {
    expect(getDisplayName({ userName: "jdoe", firstName: " " })).toBe("jdoe");
  });
});

describe("parseDate", () => {
  it("parses timestamps and ISO strings", () => {
    const ms = Date.UTC(2024, 0, 2);
    expect(parseDate(String(ms))?.valueOf()).toBe(ms);
    expect(parseDate(ms)?.valueOf()).toBe(ms);
    expect(parseDate("2024-01-02T00:00:00.000Z")?.valueOf()).toBe(ms);
  });

  it("returns null for empty or invalid values", () => {
    expect(parseDate(null)).toBeNull();
    expect(parseDate("")).toBeNull();
    expect(parseDate("not a date")).toBeNull();
  });
});
