// Aggregates the raw rows of the database into the statistics shown on the
// admin page. Pure function (no database access), so it can be unit tested.

const DAY = 24 * 60 * 60 * 1000;

const toDate = (value) => (value ? new Date(value) : null);
const time = (value) => toDate(value)?.getTime() ?? null;

// "2024-03" (UTC)
export const monthKey = (date) => {
  const d = toDate(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

// "2024-03-15" (UTC)
export const dayKey = (date) => toDate(date).toISOString().slice(0, 10);

// All the months from the month of `from` to the month of `to`, included
export const monthRange = (from, to) => {
  const months = [];
  const start = toDate(from);
  const end = toDate(to);
  let year = start.getUTCFullYear();
  let month = start.getUTCMonth();
  while (
    year < end.getUTCFullYear() ||
    (year === end.getUTCFullYear() && month <= end.getUTCMonth())
  ) {
    months.push(`${year}-${String(month + 1).padStart(2, "0")}`);
    month += 1;
    if (month === 12) {
      month = 0;
      year += 1;
    }
  }
  return months;
};

const countBy = (rows, getKey) => {
  const counts = new Map();
  rows.forEach((row) => {
    const keys = [].concat(getKey(row));
    keys.forEach((key) => {
      const k = key === null || key === undefined || key === "" ? null : key;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });
  });
  return counts;
};

// Map of key -> sorted user names
const namesBy = (users, getKey) => {
  const names = new Map();
  users.forEach((u) => {
    const key = getKey(u);
    if (!names.has(key)) names.set(key, []);
    names.get(key).push(u.userName);
  });
  names.forEach((list) => list.sort((a, b) => a.localeCompare(b)));
  return names;
};

// [{ key, count }] sorted by count (desc), the null key last
const toSortedList = (counts, limit) => {
  const list = [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => {
      if (a.key === null) return 1;
      if (b.key === null) return -1;
      return b.count - a.count;
    });
  if (!limit || list.length <= limit) return list;
  const top = list.slice(0, limit);
  const others = list.slice(limit).reduce((sum, e) => sum + e.count, 0);
  return [...top, { key: "__other__", count: others }];
};

const ratio = (part, total) => (total > 0 ? part / total : 0);
const round = (value, digits = 2) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

const median = (values) => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const growth = (current, previous) =>
  previous > 0 ? round((current - previous) / previous, 4) : null;

const arrayLength = (value) => (Array.isArray(value) ? value.length : 0);

const RECENCY_BUCKETS = [
  { key: "today", maxDays: 1 },
  { key: "week", maxDays: 7 },
  { key: "month", maxDays: 30 },
  { key: "quarter", maxDays: 90 },
  { key: "year", maxDays: 365 },
  { key: "older", maxDays: Infinity },
];

const PER_USER_BUCKETS = [
  { key: "0", min: 0, max: 0 },
  { key: "1–5", min: 1, max: 5 },
  { key: "6–20", min: 6, max: 20 },
  { key: "21–50", min: 21, max: 50 },
  { key: "51–100", min: 51, max: 100 },
  { key: "100+", min: 101, max: Infinity },
];

const bucketize = (values, buckets) =>
  buckets.map(({ key, min, max }) => ({
    key,
    count: values.filter((v) => v >= min && v <= max).length,
  }));

// One row per user, with the aggregates of their content and social graph
const buildUserList = ({
  users,
  items,
  looks,
  friendships,
  follows,
  messages = [],
  conversations = [],
}) => {
  const perUser = new Map(
    users.map((u) => [
      u.id,
      {
        items: 0,
        activeItems: 0,
        looks: 0,
        likesReceived: 0,
        dislikesReceived: 0,
        likesGiven: 0,
        friends: 0,
        pendingRequests: 0,
        followers: 0,
        followed: 0,
        messagesSent: 0,
        messagesReceived: 0,
        conversations: 0,
        firstContentAt: null,
      },
    ]),
  );
  const statsOf = (userId) => perUser.get(userId);
  const markContent = (userId, createdAt) => {
    const stats = statsOf(userId);
    if (!stats) return;
    const t = time(createdAt);
    if (
      t !== null &&
      (stats.firstContentAt === null || t < stats.firstContentAt)
    )
      stats.firstContentAt = t;
  };
  const likesGivenBy = new Map();
  const addLikesGiven = (likes) =>
    (likes ?? []).forEach((id) =>
      likesGivenBy.set(id, (likesGivenBy.get(id) ?? 0) + 1),
    );

  items.forEach((item) => {
    const stats = statsOf(item.userId);
    if (stats) {
      stats.items += 1;
      if (item.active !== false) stats.activeItems += 1;
      stats.likesReceived += arrayLength(item.likes);
      stats.dislikesReceived += arrayLength(item.dislikes);
    }
    markContent(item.userId, item.createdAt);
    addLikesGiven(item.likes);
  });

  looks.forEach((look) => {
    const stats = statsOf(look.userId);
    if (stats) {
      stats.looks += 1;
      stats.likesReceived += arrayLength(look.likes);
      stats.dislikesReceived += arrayLength(look.dislikes);
    }
    markContent(look.userId, look.createdAt);
    addLikesGiven(look.likes);
  });

  // A friendship is stored once per user (2 rows) once accepted, a pending
  // request is a single row with pending = true.
  const acceptedFriendships = friendships.filter((f) => !f.pending);
  const pendingFriendships = friendships.filter((f) => f.pending);
  acceptedFriendships.forEach((f) => {
    const stats = statsOf(f.userId);
    if (stats) stats.friends += 1;
  });
  pendingFriendships.forEach((f) => {
    const stats = statsOf(f.friendId);
    if (stats) stats.pendingRequests += 1;
  });
  follows.forEach((f) => {
    const follower = statsOf(f.followerId);
    const followed = statsOf(f.followedId);
    if (follower) follower.followed += 1;
    if (followed) followed.followers += 1;
  });
  messages.forEach((m) => {
    const sender = statsOf(m.senderId);
    const recipient = statsOf(m.recipientId);
    if (sender) sender.messagesSent += 1;
    if (recipient) recipient.messagesReceived += 1;
  });
  conversations.forEach((c) => {
    [c.userOneId, c.userTwoId].forEach((id) => {
      const stats = statsOf(id);
      if (stats) stats.conversations += 1;
    });
  });
  likesGivenBy.forEach((count, userId) => {
    const stats = statsOf(userId);
    if (stats) stats.likesGiven = count;
  });

  return users
    .map((u) => {
      const stats = perUser.get(u.id);
      return {
        id: u.id,
        userName: u.userName,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        hasAvatar: !!u.avatar,
        avatar: u.avatar ?? null,
        language: u.language,
        gender: u.gender,
        verifiedEmail: !!u.verifiedEmail,
        archived: !!u.archived,
        usernameChange: u.usernameChange ?? 0,
        createdAt: toDate(u.createdAt)?.toISOString() ?? null,
        lastActive: toDate(u.lastActive)?.toISOString() ?? null,
        ...stats,
        firstContentAt: stats.firstContentAt
          ? new Date(stats.firstContentAt).toISOString()
          : null,
      };
    })
    .sort((a, b) => a.id - b.id);
};

// Archived accounts are not considered as users in the statistics: they
// are left out, together with their items, looks, social links, likes
// and notifications. They still are in the users list (to be restored).
const withoutArchivedUsers = (data) => {
  const users = (data.users ?? []).filter((u) => !u.archived);
  const ids = new Set(users.map((u) => u.id));
  const keepActive = (list) => (list ?? []).filter((id) => ids.has(id));
  const content = (rows) =>
    (rows ?? [])
      .filter((r) => ids.has(r.userId))
      .map((r) => ({
        ...r,
        likes: keepActive(r.likes),
        dislikes: keepActive(r.dislikes),
        ...(r.sharedWith ? { sharedWith: keepActive(r.sharedWith) } : {}),
      }));
  return {
    ...data,
    users,
    items: content(data.items),
    looks: content(data.looks),
    friendships: (data.friendships ?? []).filter(
      (f) => ids.has(f.userId) && ids.has(f.friendId),
    ),
    follows: (data.follows ?? []).filter(
      (f) => ids.has(f.followerId) && ids.has(f.followedId),
    ),
    notifications: (data.notifications ?? []).filter((n) => ids.has(n.userId)),
    messages: (data.messages ?? []).filter(
      (m) => ids.has(m.senderId) && ids.has(m.recipientId),
    ),
    conversations: (data.conversations ?? []).filter(
      (c) => ids.has(c.userOneId) && ids.has(c.userTwoId),
    ),
  };
};

// Statistics of the given rows (archived users already left out)
const computeStats = (
  {
    users = [],
    items = [],
    looks = [],
    friendships = [],
    follows = [],
    notifications = [],
    honeypots = [],
    messages = [],
    conversations = [],
  },
  now = new Date(),
) => {
  const nowTime = time(now);
  const daysAgo = (value) => {
    const t = time(value);
    return t === null ? Infinity : (nowTime - t) / DAY;
  };
  const within = (value, days) => daysAgo(value) < days;

  const userList = buildUserList({
    users,
    items,
    looks,
    friendships,
    follows,
    messages,
    conversations,
  });
  const acceptedFriendships = friendships.filter((f) => !f.pending);
  const pendingFriendships = friendships.filter((f) => f.pending);

  // ---------- User KPIs ----------
  const totalUsers = users.length;
  const verifiedUsers = users.filter((u) => u.verifiedEmail).length;
  const dau = users.filter((u) => within(u.lastActive, 1)).length;
  const wau = users.filter((u) => within(u.lastActive, 7)).length;
  const mau = users.filter((u) => within(u.lastActive, 30)).length;
  const newUsers7d = users.filter((u) => within(u.createdAt, 7)).length;
  const newUsers30d = users.filter((u) => within(u.createdAt, 30)).length;
  const newUsersPrev30d = users.filter(
    (u) => daysAgo(u.createdAt) >= 30 && daysAgo(u.createdAt) < 60,
  ).length;
  const usersWithItem = userList.filter((u) => u.items > 0).length;
  const usersWithLook = userList.filter((u) => u.looks > 0).length;
  const usersWithFriend = userList.filter((u) => u.friends > 0).length;
  const usersWithContent = userList.filter((u) => u.items + u.looks > 0);
  const timeToFirstContentDays = usersWithContent
    .filter((u) => u.createdAt && u.firstContentAt)
    .map((u) =>
      Math.max(0, (time(u.firstContentAt) - time(u.createdAt)) / DAY),
    );
  const accountAgesDays = users
    .filter((u) => u.createdAt)
    .map((u) => daysAgo(u.createdAt));

  // ---------- Item KPIs ----------
  const totalItems = items.length;
  const activeItems = items.filter((i) => i.active !== false).length;
  const itemLikes = items.reduce((s, i) => s + arrayLength(i.likes), 0);
  const itemDislikes = items.reduce((s, i) => s + arrayLength(i.dislikes), 0);

  // ---------- Look KPIs ----------
  const totalLooks = looks.length;
  const activeLooks = looks.filter((l) => l.active !== false).length;
  const lookLikes = looks.reduce((s, l) => s + arrayLength(l.likes), 0);
  const lookDislikes = looks.reduce((s, l) => s + arrayLength(l.dislikes), 0);
  const looksFromItems = looks.filter((l) => !l.mediaId).length;
  const itemsPerLook = looks.map((l) => arrayLength(l.items));

  // Items used in at least one look
  const itemsInLooks = new Set();
  looks.forEach((l) => (l.items ?? []).forEach((id) => itemsInLooks.add(id)));
  const usedItems = items.filter((i) => itemsInLooks.has(i.id)).length;

  // ---------- Social / notifications ----------
  const friendshipsCount = acceptedFriendships.length / 2;
  const notificationsSeen = notifications.filter((n) => n.seen).length;

  const contentCreated30d =
    items.filter((i) => within(i.createdAt, 30)).length +
    looks.filter((l) => within(l.createdAt, 30)).length;
  const contentCreatedPrev30d =
    items.filter((i) => daysAgo(i.createdAt) >= 30 && daysAgo(i.createdAt) < 60)
      .length +
    looks.filter((l) => daysAgo(l.createdAt) >= 30 && daysAgo(l.createdAt) < 60)
      .length;

  // ---------- Messages (no content: only who wrote to whom, and when) ----------
  const messages30d = messages.filter((m) => within(m.createdAt, 30));
  const messagesPrev30d = messages.filter(
    (m) => daysAgo(m.createdAt) >= 30 && daysAgo(m.createdAt) < 60,
  ).length;
  const messagesRead = messages.filter((m) => m.read).length;
  const acceptedConversations = conversations.filter(
    (c) => c.status === "accepted",
  ).length;
  const messagingUsers = userList.filter((u) => u.messagesSent > 0).length;
  const messagingUsers30d = new Set(messages30d.map((m) => m.senderId)).size;

  const kpis = {
    totalUsers,
    verifiedUsers,
    verificationRate: round(ratio(verifiedUsers, totalUsers), 4),
    unverifiedUsers: totalUsers - verifiedUsers,
    dau,
    wau,
    mau,
    stickiness: round(ratio(dau, mau), 4),
    newUsers7d,
    newUsers30d,
    newUsersGrowth: growth(newUsers30d, newUsersPrev30d),
    activationRate: round(ratio(usersWithContent.length, totalUsers), 4),
    usersWithItem,
    usersWithLook,
    usersWithFriend,
    usersWithAvatar: users.filter((u) => u.avatar).length,
    medianDaysToFirstContent: round(median(timeToFirstContentDays), 1),
    medianAccountAgeDays: round(median(accountAgesDays), 0),
    usernameChanges: users.reduce((s, u) => s + (u.usernameChange ?? 0), 0),

    totalItems,
    activeItems,
    archivedItems: totalItems - activeItems,
    privateItems: items.filter((i) => i.private).length,
    favoriteItems: items.filter((i) => i.favorite).length,
    sharedItems: items.filter((i) => arrayLength(i.sharedWith) > 0).length,
    itemsWithLink: items.filter((i) => i.link).length,
    itemsWithBrand: items.filter((i) => i.brand).length,
    itemsUsedInLooks: usedItems,
    itemUsageRate: round(ratio(usedItems, totalItems), 4),
    avgItemsPerUser: round(ratio(totalItems, totalUsers), 1),
    avgItemsPerActiveCreator: round(ratio(totalItems, usersWithItem), 1),
    medianItemsPerUser: median(userList.map((u) => u.items)),
    itemLikes,
    itemDislikes,

    totalLooks,
    activeLooks,
    archivedLooks: totalLooks - activeLooks,
    privateLooks: looks.filter((l) => l.private).length,
    favoriteLooks: looks.filter((l) => l.favorite).length,
    looksFromItems,
    looksWithPhoto: totalLooks - looksFromItems,
    avgItemsPerLook: round(
      ratio(
        itemsPerLook.reduce((s, n) => s + n, 0),
        itemsPerLook.length,
      ),
      1,
    ),
    avgLooksPerUser: round(ratio(totalLooks, totalUsers), 1),
    lookLikes,
    lookDislikes,
    likeRatio: round(
      ratio(
        itemLikes + lookLikes,
        itemLikes + lookLikes + itemDislikes + lookDislikes,
      ),
      4,
    ),

    contentCreated30d,
    contentGrowth: growth(contentCreated30d, contentCreatedPrev30d),

    friendships: friendshipsCount,
    pendingFriendRequests: pendingFriendships.length,
    follows: follows.length,
    avgFriendsPerUser: round(ratio(acceptedFriendships.length, totalUsers), 1),
    notifications: notifications.length,
    notificationsSeen,
    notificationsSeenRate: round(
      ratio(notificationsSeen, notifications.length),
      4,
    ),
    messages: messages.length,
    messages30d: messages30d.length,
    messagesGrowth: growth(messages30d.length, messagesPrev30d),
    messagesRead,
    messagesReadRate: round(ratio(messagesRead, messages.length), 4),
    conversations: conversations.length,
    acceptedConversations,
    pendingConversations: conversations.length - acceptedConversations,
    avgMessagesPerConversation: round(
      ratio(messages.length, conversations.length),
      1,
    ),
    messagingUsers,
    messagingUsers30d,
    messagingRate: round(ratio(messagingUsers, totalUsers), 4),

    honeypotCatches: honeypots.length,
    honeypotCatches30d: honeypots.filter((h) => within(h.createdAt, 30)).length,
  };

  // ---------- Monthly timeline ----------
  const allDates = [
    ...users.map((u) => u.createdAt),
    ...items.map((i) => i.createdAt),
    ...looks.map((l) => l.createdAt),
  ]
    .map(time)
    .filter((t) => t !== null);
  const firstTime = allDates.length ? Math.min(...allDates) : nowTime;
  const months = monthRange(new Date(firstTime), now);

  const monthCounts = (rows) =>
    countBy(
      rows.filter((r) => r.createdAt),
      (r) => monthKey(r.createdAt),
    );
  const signupsByMonth = monthCounts(users);
  const verifiedByMonth = monthCounts(users.filter((u) => u.verifiedEmail));
  const itemsByMonth = monthCounts(items);
  const looksByMonth = monthCounts(looks);
  const friendshipsByMonth = countBy(
    acceptedFriendships.filter((f) => f.createdAt),
    (f) => monthKey(f.createdAt),
  );
  const followsByMonth = monthCounts(follows);
  const notificationsByMonth = monthCounts(notifications);
  const honeypotsByMonth = monthCounts(honeypots);
  const messagesByMonth = monthCounts(messages);
  const conversationsByMonth = monthCounts(conversations);
  const signupNamesByMonth = namesBy(
    users.filter((u) => u.createdAt),
    (u) => monthKey(u.createdAt),
  );
  const lastSeenNamesByMonth = namesBy(
    users.filter((u) => u.lastActive),
    (u) => monthKey(u.lastActive),
  );
  const lastActiveByMonth = countBy(
    users.filter((u) => u.lastActive),
    (u) => monthKey(u.lastActive),
  );

  let cumulativeUsers = 0;
  let cumulativeItems = 0;
  let cumulativeLooks = 0;
  const timeline = months.map((month) => {
    const signups = signupsByMonth.get(month) ?? 0;
    const newItems = itemsByMonth.get(month) ?? 0;
    const newLooks = looksByMonth.get(month) ?? 0;
    cumulativeUsers += signups;
    cumulativeItems += newItems;
    cumulativeLooks += newLooks;
    return {
      month,
      signups,
      verifiedSignups: verifiedByMonth.get(month) ?? 0,
      items: newItems,
      looks: newLooks,
      friendships: (friendshipsByMonth.get(month) ?? 0) / 2,
      follows: followsByMonth.get(month) ?? 0,
      notifications: notificationsByMonth.get(month) ?? 0,
      honeypots: honeypotsByMonth.get(month) ?? 0,
      messages: messagesByMonth.get(month) ?? 0,
      conversations: conversationsByMonth.get(month) ?? 0,
      lastSeen: lastActiveByMonth.get(month) ?? 0,
      // User names, for the tooltips
      signupUsers: signupNamesByMonth.get(month) ?? [],
      lastSeenUsers: lastSeenNamesByMonth.get(month) ?? [],
      cumulativeUsers,
      cumulativeItems,
      cumulativeLooks,
    };
  });

  // ---------- Daily activity (last 90 days) ----------
  const DAYS = 90;
  const dayKeys = [];
  for (let i = DAYS - 1; i >= 0; i -= 1) {
    dayKeys.push(dayKey(new Date(nowTime - i * DAY)));
  }
  const dayCounts = (rows, field = "createdAt") =>
    countBy(
      rows.filter((r) => r[field] && within(r[field], DAYS + 1)),
      (r) => dayKey(r[field]),
    );
  const signupsByDay = dayCounts(users);
  const itemsByDay = dayCounts(items);
  const looksByDay = dayCounts(looks);
  const lastSeenByDay = dayCounts(users, "lastActive");
  const messagesByDay = dayCounts(messages);
  const recentNames = (field) =>
    namesBy(
      users.filter((u) => u[field] && within(u[field], DAYS + 1)),
      (u) => dayKey(u[field]),
    );
  const signupNamesByDay = recentNames("createdAt");
  const lastSeenNamesByDay = recentNames("lastActive");
  const daily = dayKeys.map((day) => ({
    day,
    signups: signupsByDay.get(day) ?? 0,
    items: itemsByDay.get(day) ?? 0,
    looks: looksByDay.get(day) ?? 0,
    lastSeen: lastSeenByDay.get(day) ?? 0,
    messages: messagesByDay.get(day) ?? 0,
    signupUsers: signupNamesByDay.get(day) ?? [],
    lastSeenUsers: lastSeenNamesByDay.get(day) ?? [],
  }));

  // ---------- When is content created (weekday x hour, UTC) ----------
  const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
  [...items, ...looks].forEach((row) => {
    const d = toDate(row.createdAt);
    if (!d) return;
    // Monday = 0 ... Sunday = 6
    heatmap[(d.getUTCDay() + 6) % 7][d.getUTCHours()] += 1;
  });

  // ---------- Distributions ----------
  const recency = RECENCY_BUCKETS.map((bucket, index) => {
    const min = index === 0 ? 0 : RECENCY_BUCKETS[index - 1].maxDays;
    return {
      key: bucket.key,
      count: users.filter((u) => {
        const d = daysAgo(u.lastActive);
        return d >= min && d < bucket.maxDays;
      }).length,
    };
  });

  const funnel = [
    { key: "signedUp", count: totalUsers },
    { key: "verified", count: verifiedUsers },
    { key: "addedItem", count: usersWithItem },
    { key: "createdLook", count: usersWithLook },
    { key: "madeFriend", count: usersWithFriend },
  ];

  const top = (field, limit = 10) =>
    [...userList]
      .filter((u) => u[field] > 0)
      .sort((a, b) => b[field] - a[field])
      .slice(0, limit)
      .map((u) => ({ id: u.id, userName: u.userName, count: u[field] }));

  return {
    generatedAt: toDate(now).toISOString(),
    kpis,
    timeline,
    daily,
    heatmap,
    users: {
      list: userList,
      recency,
      funnel,
      gender: toSortedList(countBy(users, (u) => u.gender)),
      language: toSortedList(countBy(users, (u) => u.language)),
      itemsPerUser: bucketize(
        userList.map((u) => u.items),
        PER_USER_BUCKETS,
      ),
      looksPerUser: bucketize(
        userList.map((u) => u.looks),
        PER_USER_BUCKETS,
      ),
    },
    items: {
      byCategory: toSortedList(
        countBy(items, (i) => i.category),
        12,
      ),
      byStatus: toSortedList(countBy(items, (i) => i.status ?? "S0")),
      byColor: toSortedList(
        countBy(items, (i) => i.colors ?? []),
        12,
      ),
      byPattern: toSortedList(
        countBy(items, (i) => i.pattern),
        10,
      ),
      byBrand: toSortedList(
        countBy(items, (i) => (i.brand ? i.brand.trim().toLowerCase() : null)),
        12,
      ).filter((e) => e.key !== null),
    },
    looks: {
      byCategory: toSortedList(
        countBy(looks, (l) => l.category),
        12,
      ),
      bySeason: toSortedList(countBy(looks, (l) => l.season)),
      itemsPerLook: toSortedList(
        countBy(looks, (l) => Math.min(arrayLength(l.items), 8)),
      )
        .filter((e) => e.key !== null)
        .sort((a, b) => a.key - b.key),
    },
    notifications: {
      byType: toSortedList(countBy(notifications, (n) => n.type ?? 0)),
    },
    top: {
      items: top("items"),
      looks: top("looks"),
      likesReceived: top("likesReceived"),
      friends: top("friends"),
      followers: top("followers"),
      messagesSent: top("messagesSent"),
      conversations: top("conversations"),
    },
  };
};

/**
 * @param {Record<string, any[]>} data rows of the users, items, looks,
 *   friendships, follows, notifications, honeypots, messages and
 *   conversations tables
 * @param {Date} [now]
 */
export const computeAdminStats = (data, now = new Date()) => {
  const stats = computeStats(withoutArchivedUsers(data), now);
  const allUsers = data.users ?? [];
  return {
    ...stats,
    kpis: {
      ...stats.kpis,
      archivedUsers: allUsers.filter((u) => u.archived).length,
    },
    users: {
      ...stats.users,
      // Every account. The rows of the archived ones are computed on all
      // the data, as they are not part of the statistics.
      list: buildUserList({
        users: allUsers,
        items: data.items ?? [],
        looks: data.looks ?? [],
        friendships: data.friendships ?? [],
        follows: data.follows ?? [],
        messages: data.messages ?? [],
        conversations: data.conversations ?? [],
      }).map((row) =>
        row.archived
          ? row
          : stats.users.list.find((active) => active.id === row.id),
      ),
    },
  };
};
