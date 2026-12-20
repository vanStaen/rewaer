import type { ReportedElementType } from "@helpers/moderationApi";

export interface CountEntry<K = string | number | null> {
  key: K;
  count: number;
}

export interface AdminUserRow {
  id: number;
  userName: string;
  firstName: string;
  lastName: string | null;
  email: string;
  hasAvatar: boolean;
  avatar: string | null;
  language: string;
  gender: number;
  verifiedEmail: boolean;
  archived: boolean;
  usernameChange: number;
  createdAt: string | null;
  lastActive: string | null;
  items: number;
  activeItems: number;
  looks: number;
  likesReceived: number;
  dislikesReceived: number;
  likesGiven: number;
  friends: number;
  pendingRequests: number;
  followers: number;
  followed: number;
  messagesSent: number;
  messagesReceived: number;
  conversations: number;
  firstContentAt: string | null;
}

export interface AdminKpis {
  totalUsers: number;
  verifiedUsers: number;
  verificationRate: number;
  unverifiedUsers: number;
  archivedUsers: number;
  dau: number;
  wau: number;
  mau: number;
  stickiness: number;
  newUsers7d: number;
  newUsers30d: number;
  newUsersGrowth: number | null;
  activationRate: number;
  usersWithItem: number;
  usersWithLook: number;
  usersWithFriend: number;
  usersWithAvatar: number;
  medianDaysToFirstContent: number;
  medianAccountAgeDays: number;
  usernameChanges: number;
  totalItems: number;
  activeItems: number;
  archivedItems: number;
  privateItems: number;
  favoriteItems: number;
  sharedItems: number;
  itemsWithLink: number;
  itemsWithBrand: number;
  itemsUsedInLooks: number;
  itemUsageRate: number;
  avgItemsPerUser: number;
  avgItemsPerActiveCreator: number;
  medianItemsPerUser: number;
  itemLikes: number;
  itemDislikes: number;
  totalLooks: number;
  activeLooks: number;
  archivedLooks: number;
  privateLooks: number;
  favoriteLooks: number;
  looksFromItems: number;
  looksWithPhoto: number;
  avgItemsPerLook: number;
  avgLooksPerUser: number;
  lookLikes: number;
  lookDislikes: number;
  likeRatio: number;
  contentCreated30d: number;
  contentGrowth: number | null;
  friendships: number;
  pendingFriendRequests: number;
  follows: number;
  avgFriendsPerUser: number;
  notifications: number;
  notificationsSeen: number;
  notificationsSeenRate: number;
  honeypotCatches: number;
  honeypotCatches30d: number;
  messages: number;
  messages30d: number;
  messagesGrowth: number | null;
  messagesRead: number;
  messagesReadRate: number;
  conversations: number;
  acceptedConversations: number;
  pendingConversations: number;
  avgMessagesPerConversation: number;
  messagingUsers: number;
  messagingUsers30d: number;
  messagingRate: number;
}

export interface MonthPoint {
  month: string;
  signups: number;
  verifiedSignups: number;
  items: number;
  looks: number;
  friendships: number;
  follows: number;
  notifications: number;
  honeypots: number;
  messages: number;
  conversations: number;
  lastSeen: number;
  // Names of the users who signed up / were last seen that month
  signupUsers: string[];
  lastSeenUsers: string[];
  cumulativeUsers: number;
  cumulativeItems: number;
  cumulativeLooks: number;
}

export interface DayPoint {
  day: string;
  signups: number;
  items: number;
  looks: number;
  lastSeen: number;
  messages: number;
  signupUsers: string[];
  lastSeenUsers: string[];
}

export interface TopUser {
  id: number;
  userName: string;
  count: number;
}

export interface AdminStats {
  generatedAt: string;
  kpis: AdminKpis;
  timeline: MonthPoint[];
  daily: DayPoint[];
  heatmap: number[][];
  users: {
    list: AdminUserRow[];
    recency: CountEntry<string>[];
    funnel: CountEntry<string>[];
    gender: CountEntry<number | null>[];
    language: CountEntry<string | null>[];
    itemsPerUser: CountEntry<string>[];
    looksPerUser: CountEntry<string>[];
  };
  items: {
    byCategory: CountEntry<string | null>[];
    byStatus: CountEntry<string | null>[];
    byColor: CountEntry<string | null>[];
    byPattern: CountEntry<string | null>[];
    byBrand: CountEntry<string | null>[];
  };
  looks: {
    byCategory: CountEntry<string | null>[];
    bySeason: CountEntry<string | null>[];
    itemsPerLook: CountEntry<number>[];
  };
  notifications: {
    byType: CountEntry<number | null>[];
  };
  top: {
    items: TopUser[];
    looks: TopUser[];
    likesReceived: TopUser[];
    friends: TopUser[];
    followers: TopUser[];
    messagesSent: TopUser[];
    conversations: TopUser[];
  };
}

export type ReportStatus = "open" | "resolved" | "dismissed";

export interface ReportUser {
  id: number;
  userName: string | null;
  firstName: string | null;
  lastName: string | null;
  avatar: string | null;
  archived: boolean;
}

export interface AdminReport {
  id: number;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
  reporter: ReportUser;
  reported: ReportUser;
  /** The reported content, when the report is not about the user */
  elementType: ReportedElementType | null;
  elementId: number | null;
  /** Copy of its text, taken when it was reported */
  elementText: string | null;
  /** When an admin deleted the content */
  contentRemovedAt: string | null;
}

export interface ReportedUserSummary {
  user: ReportUser;
  total: number;
  open: number;
  reporters: number;
  reasons: Record<string, number>;
  lastReportAt: string;
}

/** The reports about one item, look or inspiration */
export interface ReportedContentSummary {
  /** "<type>-<id>" */
  key: string;
  type: "item" | "look" | "inspiration";
  id: number;
  author: ReportUser;
  /** Its title or text, or the copy taken when it was reported */
  text: string | null;
  mediaId: string | null;
  /** False once it was deleted, by the admin or its owner */
  exists: boolean;
  contentRemovedAt: string | null;
  total: number;
  open: number;
  reporters: number;
  reasons: Record<string, number>;
  lastReportAt: string;
  lastReportId: number;
  lastOpenReportId: number | null;
}

export interface AdminReports {
  reports: AdminReport[];
  reportedUsers: ReportedUserSummary[];
  reportedContent: ReportedContentSummary[];
  openCount: number;
}

// Contact tab: messages written to "rewaer" from the contact link
export interface ContactThreadMessage {
  id: number;
  text: string;
  /** An answer of the team */
  fromAdmin: boolean;
  read: boolean;
  createdAt: string;
}

/** A conversation with rewaer, of a user or a visitor */
export interface ContactThread {
  /** "conversation-<id>" */
  key: string;
  /** The id of the conversation */
  id: number;
  /** The user of the thread; null for a visitor */
  user: ReportUser | null;
  /** The visitor of the thread (answered by email); null for a user */
  visitor: { name: string; email: string } | null;
  messages: ContactThreadMessage[];
  /** Messages the team has not read */
  unreadCount: number;
  /**
   * Marked as resolved by the team: read only, a new message of the user
   * or visitor starts a new conversation
   */
  resolved: boolean;
}

export interface AdminContact {
  threads: ContactThread[];
  unreadCount: number;
}
