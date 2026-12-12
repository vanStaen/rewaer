import { apiJson, apiRequest } from "@helpers/api";
import { ConversationListEntry } from "./messageApi";

/** The name of the contact conversation, in the inbox (/inbox/rewaer) */
export const CONTACT_USERNAME = "rewaer";

/** Most characters a contact message can have (same as the server) */
export const CONTACT_MESSAGE_MAX_LENGTH = 2000;

export interface ContactMessage {
  id: number;
  text: string;
  /** An answer of the team, else written by the user or visitor */
  fromAdmin: boolean;
  read: boolean;
  /** Marked as resolved by the team */
  resolved?: boolean;
  createdAt: string;
}

export interface VisitorContactInput {
  name: string;
  email: string;
  text: string;
  /** Hidden field: only bots fill it */
  honeypot?: string;
}

/** The contact conversation of the logged-in user, oldest first */
export const getContactThread = async (): Promise<ContactMessage[]> =>
  (await apiJson<{ messages: ContactMessage[] }>("/contactmessage", "GET"))
    .messages ?? [];

export const postContactMessage = async (
  text: string,
): Promise<ContactMessage> =>
  (await apiJson("/contactmessage", "POST", { text })).message;

/** A visitor (not logged in) writes to the team */
export const postVisitorContactMessage = async (
  input: VisitorContactInput,
): Promise<ContactMessage> =>
  (await apiJson("/contactmessage", "POST", input)).message;

/** Marks the answers of the team as read */
export const postContactRead = async (): Promise<void> => {
  await apiRequest("/contactmessage/read", "POST");
};

/**
 * Whether the team marked the contact conversation as resolved: all its
 * messages are. A new message reopens it.
 */
export const isContactResolved = (messages: ContactMessage[]): boolean =>
  messages.length > 0 && messages.every((m) => m.resolved);

/** Router state of a link that starts a new conversation with rewaer */
export interface ContactLinkState {
  newContactConversation?: boolean;
}

/** The state to give a link to the contact conversation, to start anew */
export const NEW_CONTACT_CONVERSATION_STATE: ContactLinkState = {
  newContactConversation: true,
};

/**
 * The contact thread split in the conversation shown (`current`) and the
 * conversations the team resolved before it (`earlier`). A message written
 * after a resolved one starts a new conversation. With `startNew`, a thread
 * all resolved is in the past: the conversation shown is a new, empty one.
 */
export const splitContactThread = (
  messages: ContactMessage[],
  startNew = false,
): { earlier: ContactMessage[]; current: ContactMessage[] } => {
  if (isContactResolved(messages)) {
    return startNew
      ? { earlier: messages, current: [] }
      : { earlier: [], current: messages };
  }
  const lastResolved = messages.findLastIndex((m) => m.resolved);
  return {
    earlier: messages.slice(0, lastResolved + 1),
    current: messages.slice(lastResolved + 1),
  };
};

/**
 * The contact conversation as an entry of the list of conversations, or
 * null while it has no message. Its id is negative: it's not a conversation
 * between users.
 */
export const contactListEntry = (
  messages: ContactMessage[],
  myId: number | null,
): ConversationListEntry | null => {
  const last = messages.at(-1);
  if (!last) return null;
  const me = Number(myId);
  // Not a user: an id no user has
  const rewaerId = -1;
  return {
    id: -1,
    status: "accepted",
    requesterId: me,
    isRequest: false,
    isWaiting: false,
    // Resolved: listed with the archived conversations
    archived: isContactResolved(messages),
    user: {
      id: rewaerId,
      userName: CONTACT_USERNAME,
      firstName: CONTACT_USERNAME,
    },
    lastMessage: {
      id: last.id,
      conversationId: -1,
      senderId: last.fromAdmin ? rewaerId : me,
      recipientId: last.fromAdmin ? me : rewaerId,
      text: last.text,
      read: last.read,
      createdAt: last.createdAt,
    },
    unreadCount: messages.filter((m) => m.fromAdmin && !m.read).length,
  };
};
