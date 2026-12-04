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
    archived: false,
    usernameChange: 0,
    createdAt: new Date("2024-03-02T10:00:00Z"),
    lastActive: daysAgo(100),
  },
  // Archived: not a user in the statistics
  {
    id: 4,
    userName: "dora",
    email: "d@d.com",
    avatar: "d.jpg",
    language: "de",
    gender: 2,
    verifiedEmail: true,
    archived: true,
    usernameChange: 2,
    createdAt: daysAgo(20),
    lastActive: daysAgo(0.2),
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
  {
    id: 13,
    userId: 4,
    category: "I9",
    status: "S0",
    colors: ["C5"],
    brand: "Dora",
    active: true,
    private: false,
    favorite: true,
    sharedWith: [],
    likes: [1],
    dislikes: [],
    createdAt: daysAgo(1),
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
  {
    id: 21,
    userId: 4,
    mediaId: "x",
    category: "L2",
    season: "S2",
    items: [13],
    active: true,
    private: false,
    favorite: false,
    likes: [],
    dislikes: [],
    createdAt: daysAgo(1),
  },
];

const friendships = [
  { userId: 1, friendId: 2, pending: false, createdAt: daysAgo(4) },
  { userId: 2, friendId: 1, pending: false, createdAt: daysAgo(4) },
  { userId: 3, friendId: 1, pending: true, createdAt: daysAgo(1) },
  { userId: 1, friendId: 4, pending: false, createdAt: daysAgo(2) },
  { userId: 4, friendId: 1, pending: false, createdAt: daysAgo(2) },
];
const follows = [
  { followerId: 2, followedId: 1, createdAt: daysAgo(4) },
  { followerId: 4, followedId: 1, createdAt: daysAgo(3) },
];
const notifications = [
  { userId: 1, type: 12, seen: true, createdAt: daysAgo(3) },
  { userId: 2, type: 12, seen: false, createdAt: daysAgo(2) },
  { userId: 1, type: 1, seen: false, createdAt: daysAgo(1) },
  { userId: 4, type: 13, seen: false, createdAt: daysAgo(1) },
];
const honeypots = [{ createdAt: daysAgo(40) }, { createdAt: daysAgo(2) }];

const conversations = [
  { userOneId: 1, userTwoId: 2, status: "accepted", createdAt: daysAgo(40) },
  { userOneId: 1, userTwoId: 3, status: "pending", createdAt: daysAgo(3) },
  // With an archived user: left out
  { userOneId: 1, userTwoId: 4, status: "accepted", createdAt: daysAgo(3) },
];
const messages = [
  { senderId: 1, recipientId: 2, read: true, createdAt: daysAgo(40) },
  { senderId: 2, recipientId: 1, read: true, createdAt: daysAgo(2) },
  { senderId: 1, recipientId: 2, read: false, createdAt: daysAgo(1) },
  { senderId: 3, recipientId: 1, read: false, createdAt: daysAgo(3) },
  { senderId: 4, recipientId: 1, read: true, createdAt: daysAgo(1) },
];

const stats = computeAdminStats(
  {
    users,
    items,
    looks,
    friendships,
    follows,
    notifications,
    honeypots,
    messages,
    conversations,
  },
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

  it("computes the messaging KPIs, archived users left out", () => {
    const { kpis } = stats;
    expect(kpis.messages).toBe(4);
    expect(kpis.messages30d).toBe(3);
    expect(kpis.messagesGrowth).toBe(2);
    expect(kpis.messagesRead).toBe(2);
    expect(kpis.messagesReadRate).toBe(0.5);
    expect(kpis.conversations).toBe(2);
    expect(kpis.acceptedConversations).toBe(1);
    expect(kpis.pendingConversations).toBe(1);
    expect(kpis.avgMessagesPerConversation).toBe(2);
    expect(kpis.messagingUsers).toBe(3);
    expect(kpis.messagingUsers30d).toBe(3);
    expect(kpis.messagingRate).toBe(1);
  });

  it("counts messages per month, per day and per user", () => {
    const june = stats.timeline[stats.timeline.length - 1];
    expect(june.messages).toBe(3);
    expect(june.conversations).toBe(1);
    expect(stats.daily[88].messages).toBe(1);
    const admin = stats.users.list.find((u) => u.id === 1);
    expect(admin).toMatchObject({
      messagesSent: 2,
      messagesReceived: 2,
      conversations: 2,
      avatar: "a.jpg",
    });
    expect(stats.top.messagesSent[0]).toEqual({
      id: 1,
      userName: "admin",
      count: 2,
    });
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

  it("does not consider archived users as users", () => {
    const { kpis } = stats;
    // dora is archived: her account, content and links are left out
    expect(kpis.totalUsers).toBe(3);
    expect(kpis.archivedUsers).toBe(1);
    expect(kpis.dau).toBe(1);
    expect(kpis.totalItems).toBe(3);
    expect(kpis.totalLooks).toBe(1);
    expect(kpis.friendships).toBe(1);
    expect(kpis.follows).toBe(1);
    expect(kpis.notifications).toBe(3);
    expect(kpis.usersWithAvatar).toBe(1);
    expect(kpis.usernameChanges).toBe(1);
    expect(stats.users.language.map((l) => l.key)).not.toContain("de");
    expect(stats.items.byBrand.map((b) => b.key)).not.toContain("dora");
    expect(stats.timeline.at(-1).cumulativeUsers).toBe(3);
    expect(stats.timeline.at(-1).lastSeenUsers).not.toContain("dora");
    expect(stats.top.items.map((u) => u.userName)).not.toContain("dora");
    // The like of admin on her item is not counted either
    const admin = stats.users.list.find((u) => u.id === 1);
    expect(admin).toMatchObject({ friends: 1, followers: 1, likesGiven: 1 });
  });

  it("still lists the archived users, with their own content", () => {
    expect(stats.users.list.map((u) => u.userName)).toEqual([
      "admin",
      "bob",
      "carl",
      "dora",
    ]);
    const dora = stats.users.list.find((u) => u.id === 4);
    expect(dora).toMatchObject({
      archived: true,
      items: 1,
      looks: 1,
      friends: 1,
      followed: 1,
      likesReceived: 1,
    });
  });

  it("works with an empty database", () => {
    const empty = computeAdminStats({}, NOW);
    expect(empty.kpis.totalUsers).toBe(0);
    expect(empty.kpis.verificationRate).toBe(0);
    expect(empty.timeline).toHaveLength(1);
  });
});
