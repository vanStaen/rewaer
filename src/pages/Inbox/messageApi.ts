import { apiFetch, apiRequest, isOk } from "@helpers/api";
import { ApiError, apiErrorFromStatus } from "@helpers/errors";

/** Most characters a message can have (same as the server) */
export const MESSAGE_MAX_LENGTH = 2000;

export interface MessageUser {
  id: number;
  userName: string;
  firstName?: string | null;
  /** Only sent when the user chose to show it */
  lastName?: string | null;
  avatar?: string | null;
  archived?: boolean;
}

/** A user the search of a new conversation found */
export interface MessageRecipient extends MessageUser {
  isFriend: boolean;
}

export interface MessageData {
  id: number;
  conversationId: number;
  senderId: number;
  recipientId: number;
  text: string;
  read: boolean;
  /** Links whose preview the sender removed */
  hiddenLinkPreviews?: string[];
  createdAt: string;
}

export interface ConversationSummary {
  id: number;
  status: "pending" | "accepted";
  requesterId: number;
  /** Archived: still readable, but nobody can write in it anymore */
  archived?: boolean;
  archivedAt?: string | null;
  /** Id of the user who archived it */
  archivedBy?: number | null;
}

export interface ConversationListEntry extends ConversationSummary {
  /** Someone who is not a friend wants to write to you */
  isRequest: boolean;
  /** You wrote to someone who didn't accept yet */
  isWaiting: boolean;
  user: MessageUser;
  lastMessage: MessageData;
  unreadCount: number;
}

export interface ConversationThread {
  user: MessageUser;
  conversation: ConversationSummary | null;
  isRequest: boolean;
  isWaiting: boolean;
  isFriend: boolean;
  canWrite: boolean;
  /** A new conversation can be started (to write again after archiving) */
  canWriteAgain?: boolean;
  messages: MessageData[];
}

/** Throws an ApiError with the message of the server, and its status */
const throwWithServerMessage = async (response: Response): Promise<never> => {
  let message: string | undefined;
  try {
    message = (await response.json()).error;
  } catch {
    // no message from the server
  }
  const { kind } = apiErrorFromStatus(response.status);
  throw new ApiError(kind, message, response.status);
};

export const getConversations = async (): Promise<ConversationListEntry[]> => {
  const response = await apiRequest("/message/conversations", "GET");
  const data = await response.json();
  return data.conversations ?? [];
};

/**
 * The conversation with a user: the open one, or the archived one
 * `conversationId` when given
 */
export const getConversationWith = async (
  userName: string,
  conversationId?: number,
): Promise<ConversationThread> => {
  const query =
    conversationId === undefined ? "" : `?conversation=${conversationId}`;
  const response = await apiFetch(
    `/message/with/${encodeURIComponent(userName)}${query}`,
    "GET",
  );
  if (!isOk(response)) await throwWithServerMessage(response);
  return response.json();
};

/**
 * The users you can start a conversation with, whose username or first
 * name contains `query`: your friends first.
 */
export const searchRecipients = async (
  query: string,
): Promise<MessageRecipient[]> => {
  const response = await apiFetch(
    `/message/recipients?q=${encodeURIComponent(query)}`,
    "GET",
  );
  if (!isOk(response)) await throwWithServerMessage(response);
  return (await response.json()).users ?? [];
};

export const getUnreadMessagesCount = async (): Promise<number> => {
  const response = await apiRequest("/message/unread", "GET");
  const data = await response.json();
  return data.count ?? 0;
};

export const postMessage = async (
  recipientId: number,
  text: string,
): Promise<{
  message: MessageData;
  conversation: ConversationSummary;
  /** The favorite emojis of the sender, when the message changed them */
  favoriteEmojis?: string[];
}> => {
  const response = await apiFetch("/message", "POST", { recipientId, text });
  if (!isOk(response)) await throwWithServerMessage(response);
  return response.json();
};

export const postMessagesRead = async (userId: number): Promise<void> => {
  await apiRequest("/message/read", "POST", { userId });
};

export const postAcceptRequest = async (userId: number): Promise<void> => {
  await apiRequest("/message/accept", "POST", { userId });
};

/**
 * Archives the conversation with a user, for both of you: it stays
 * readable, but writing again starts a new conversation
 */
export const postArchiveConversation = async (
  userId: number,
): Promise<ConversationSummary> => {
  const response = await apiFetch("/message/archive", "POST", { userId });
  if (!isOk(response)) await throwWithServerMessage(response);
  return (await response.json()).conversation;
};

/** Refuses the message request of a user, and blocks them */
export const postRefuseRequest = async (userId: number): Promise<void> => {
  await apiRequest("/message/refuse", "POST", { userId });
};

/** Removes the preview of a link of a message you sent */
export const postHideLinkPreview = async (
  messageId: number,
  url: string,
): Promise<MessageData> => {
  const response = await apiFetch(
    `/message/${messageId}/hide-preview`,
    "POST",
    {
      url,
    },
  );
  if (!isOk(response)) await throwWithServerMessage(response);
  return (await response.json()).message;
};

export interface LinkPreviewData {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
}

// One request per link, however many times it is shown
const linkPreviews = new Map<string, Promise<LinkPreviewData | null>>();

/** Preview of a link (title, description, picture), null when there's none */
export const getLinkPreview = (
  url: string,
): Promise<LinkPreviewData | null> => {
  let promise = linkPreviews.get(url);
  if (!promise) {
    promise = apiFetch(
      `/message/link-preview?url=${encodeURIComponent(url)}`,
      "GET",
    )
      .then(async (response) =>
        isOk(response) ? ((await response.json()).preview ?? null) : null,
      )
      .catch(() => {
        // offline: try again next time
        linkPreviews.delete(url);
        return null;
      });
    linkPreviews.set(url, promise);
  }
  return promise;
};
