import { computeAdminStats, monthRange } from "./adminStats.js";

const NOW = new Date("2024-06-15T12:00:00Z");
const daysAgo = (days) => new Date(NOW.getTime() - days * 86400000);

const users = [
  {
    id: 1,
    userName: "admin",
    email: "a@a.com",
    avatar: "a.jpg",
    language: "en",
    gender: 1,
    verifiedEmail: true,
    archived: false,
    usernameChange: 1,
    createdAt: new Date("2024-01-10T10:00:00Z"),
    lastActive: daysAgo(0.5),
  },
  {
    id: 2,
    userName: "bob",
    email: "b@b.com",
    avatar: null,
    language: "fr",
    gender: 2,
    verifiedEmail: false,
    archived: false,
    usernameChange: 0,
    createdAt: daysAgo(10),
    lastActive: daysAgo(5),
  },
  {
    id: 3,
    userName: "carl",
    email: "c@c.com",
    avatar: null,
    language: "en",
    gender: 3,
    verifiedEmail: true,
    archived: true,
    usernameChange: 0,
    createdAt: new Date("2024-03-02T10:00:00Z"),
    lastActive: daysAgo(100),
  },
];

const items = [
  {
    id: 10,
    userId: 1,
    category: "I1",
    status: "S0",
    colors: ["C1", "C2"],
    brand: " Nike",
    active: true,
    private: false,
    favorite: true,
    sharedWith: [2],
    likes: [2, 3],
    dislikes: [],
    createdAt: new Date("2024-01-12T09:30:00Z"), // a Friday
  },
  {
    id: 11,
    userId: 1,
    category: "I1",
    status: "S1",
    colors: ["C1"],
    brand: "nike",
    active: false,
    private: true,
    favorite: false,
    sharedWith: [],
    likes: [],
    dislikes: [2],
    createdAt: daysAgo(3),
  },
  {
    id: 12,
    userId: 2,
    category: "I2",
    status: null,
    colors: [],
    brand: null,
    active: true,
    private: false,
    favorite: false,
    sharedWith: [],
    likes: [1],
    dislikes: [],
    createdAt: daysAgo(9),
  },
];

const looks = [
  {
    id: 20,
    userId: 1,
    mediaId: null,
    category: "L1",
    season: "S1",
    items: [10, 12],
    active: true,
    private: false,
    favorite: false,
    likes: [3],
    dislikes: [],
    createdAt: daysAgo(2),
  },
];

const friendships = [
  { userId: 1, friendId: 2, pending: false, createdAt: daysAgo(4) },
  { userId: 2, friendId: 1, pending: false, createdAt: daysAgo(4) },
  { userId: 3, friendId: 1, pending: true, createdAt: daysAgo(1) },
];
const follows = [{ followerId: 2, followedId: 1, createdAt: daysAgo(4) }];
const notifications = [
  { type: 12, seen: true, createdAt: daysAgo(3) },
  { type: 12, seen: false, createdAt: daysAgo(2) },
  { type: 1, seen: false, createdAt: daysAgo(1) },
];
const honeypots = [{ createdAt: daysAgo(40) }, { createdAt: daysAgo(2) }];

const stats = computeAdminStats(
  { users, items, looks, friendships, follows, notifications, honeypots },
  NOW,
);

describe("monthRange", () => {
  it("lists every month between two dates, across years", () => {
    expect(
      monthRange(new Date("2023-11-20Z"), new Date("2024-02-01Z")),
    ).toEqual(["2023-11", "2023-12", "2024-01", "2024-02"]);
  });
});

describe("computeAdminStats", () => {
  it("computes the user KPIs", () => {
    const { kpis } = stats;
    expect(kpis.totalUsers).toBe(3);
    expect(kpis.verifiedUsers).toBe(2);
    expect(kpis.unverifiedUsers).toBe(1);
    expect(kpis.verificationRate).toBeCloseTo(0.6667, 3);
    expect(kpis.archivedUsers).toBe(1);
    expect(kpis.dau).toBe(1);
    expect(kpis.wau).toBe(2);
    expect(kpis.mau).toBe(2);
    expect(kpis.stickiness).toBe(0.5);
    expect(kpis.newUsers7d).toBe(0);
    expect(kpis.newUsers30d).toBe(1);
    expect(kpis.newUsersGrowth).toBeNull();
    expect(kpis.usersWithItem).toBe(2);
    expect(kpis.usersWithLook).toBe(1);
    expect(kpis.usersWithFriend).toBe(2);
    expect(kpis.activationRate).toBeCloseTo(0.6667, 3);
    expect(kpis.usersWithAvatar).toBe(1);
    expect(kpis.usernameChanges).toBe(1);
  });

  it("computes the item and look KPIs", () => {
    const { kpis } = stats;
    expect(kpis.totalItems).toBe(3);
    expect(kpis.activeItems).toBe(2);
    expect(kpis.archivedItems).toBe(1);
    expect(kpis.privateItems).toBe(1);
    expect(kpis.sharedItems).toBe(1);
    expect(kpis.itemsUsedInLooks).toBe(2);
    expect(kpis.itemLikes).toBe(3);
    expect(kpis.itemDislikes).toBe(1);
    expect(kpis.totalLooks).toBe(1);
    expect(kpis.looksFromItems).toBe(1);
    expect(kpis.avgItemsPerLook).toBe(2);
    expect(kpis.likeRatio).toBe(0.8);
    expect(kpis.contentCreated30d).toBe(3);
  });

  it("computes the social KPIs", () => {
    const { kpis } = stats;
    expect(kpis.friendships).toBe(1);
    expect(kpis.pendingFriendRequests).toBe(1);
    expect(kpis.follows).toBe(1);
    expect(kpis.notifications).toBe(3);
    expect(kpis.notificationsSeen).toBe(1);
    expect(kpis.honeypotCatches).toBe(2);
    expect(kpis.honeypotCatches30d).toBe(1);
  });

  it("builds a monthly timeline from the first record to now", () => {
    expect(stats.timeline.map((m) => m.month)).toEqual([
      "2024-01",
      "2024-02",
      "2024-03",
      "2024-04",
      "2024-05",
      "2024-06",
    ]);
    const january = stats.timeline[0];
    expect(january.signups).toBe(1);
    expect(january.items).toBe(1);
    const last = stats.timeline[stats.timeline.length - 1];
    expect(last.cumulativeUsers).toBe(3);
    expect(last.cumulativeItems).toBe(3);
    expect(last.cumulativeLooks).toBe(1);
    expect(last.friendships).toBe(1);
  });

  it("builds 90 days of daily activity ending today", () => {
    expect(stats.daily).toHaveLength(90);
    expect(stats.daily[89].day).toBe("2024-06-15");
    expect(stats.daily.reduce((s, d) => s + d.items, 0)).toBe(2);
  });

  it("counts the content per weekday and hour", () => {
    // 2024-01-12 09:30 UTC is a Friday (index 4)
    expect(stats.heatmap[4][9]).toBe(1);
    expect(stats.heatmap.flat().reduce((s, n) => s + n, 0)).toBe(4);
  });

  it("gives per user aggregates without any password", () => {
    const admin = stats.users.list.find((u) => u.id === 1);
    expect(admin).toMatchObject({
      items: 2,
      activeItems: 1,
      looks: 1,
      likesReceived: 3,
      dislikesReceived: 1,
      friends: 1,
      followers: 1,
      pendingRequests: 1,
    });
    expect(admin).not.toHaveProperty("password");
    const bob = stats.users.list.find((u) => u.id === 2);
    expect(bob.likesGiven).toBe(1);
    expect(bob.followed).toBe(1);
  });

  it("groups items, looks and users by attribute", () => {
    expect(stats.items.byCategory[0]).toEqual({ key: "I1", count: 2 });
    expect(stats.items.byColor[0]).toEqual({ key: "C1", count: 2 });
    expect(stats.items.byBrand).toEqual([{ key: "nike", count: 2 }]);
    expect(stats.items.byStatus).toContainEqual({ key: "S0", count: 2 });
    expect(stats.users.language[0]).toEqual({ key: "en", count: 2 });
    expect(stats.users.funnel.map((s) => s.count)).toEqual([3, 2, 2, 1, 2]);
    expect(stats.users.recency.reduce((s, b) => s + b.count, 0)).toBe(3);
    expect(stats.notifications.byType[0]).toEqual({ key: 12, count: 2 });
  });

  it("gives the names of the users who signed up or were last seen", () => {
    const june = stats.timeline[stats.timeline.length - 1];
    expect(june.signupUsers).toEqual(["bob"]);
    expect(june.lastSeenUsers).toEqual(["admin", "bob"]);
    const march = stats.timeline[2];
    expect(march.signupUsers).toEqual(["carl"]);
    expect(march.lastSeenUsers).toEqual(["carl"]);
    const signupDay = stats.daily.find((d) => d.signups > 0);
    expect(signupDay.signupUsers).toEqual(["bob"]);
    expect(stats.daily[89].lastSeenUsers).toEqual(["admin"]);
  });

  it("works with an empty database", () => {
    const empty = computeAdminStats({}, NOW);
    expect(empty.kpis.totalUsers).toBe(0);
    expect(empty.kpis.verificationRate).toBe(0);
    expect(empty.timeline).toHaveLength(1);
  });
});
