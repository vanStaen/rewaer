import { apiJson, apiRequest } from "@helpers/api";
import { ConversationListEntry } from "./messageApi";

/**
 * The name of the conversations with rewaer, in the inbox: the open one at
 * /inbox/rewaer, a resolved one at /inbox/rewaer/:conversationId
 */
export const CONTACT_USERNAME = "rewaer";

/** Most characters a contact message can have (same as the server) */
export const CONTACT_MESSAGE_MAX_LENGTH = 2000;

export interface ContactMessage {
  id: number;
  text: string;
  /** An answer of the team, else written by the user or visitor */
  fromAdmin: boolean;
  read: boolean;
  createdAt: string;
}

/**
 * A conversation with rewaer. Once the team marks it as resolved, it is
 * read only: writing again starts a new conversation.
 */
export interface ContactConversation {
  id: number;
  resolved: boolean;
  resolvedAt?: string | null;
  /** Oldest first, never empty */
  messages: ContactMessage[];
}

export interface VisitorContactInput {
  name: string;
  email: string;
  text: string;
  /** Hidden field: only bots fill it */
  honeypot?: string;
}

/** The conversations of the logged-in user with rewaer, oldest first */
export const getContactConversations = async (): Promise<
  ContactConversation[]
> =>
  (
    await apiJson<{ conversations: ContactConversation[] }>(
      "/contactmessage",
      "GET",
    )
  ).conversations ?? [];

/** The conversation the user writes in: at most one is not resolved */
export const openContactConversation = (
  conversations: ContactConversation[],
): ContactConversation | undefined => conversations.find((c) => !c.resolved);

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
 * The id of a conversation with rewaer in the list of conversations:
 * negative, as it is not a conversation between users
 */
export const contactEntryId = (conversationId: number): number =>
  -conversationId;

/**
 * The conversations with rewaer as entries of the list of conversations.
 * The resolved ones are listed with the archived conversations.
 */
export const contactListEntries = (
  conversations: ContactConversation[],
  myId: number | null,
): ConversationListEntry[] => {
  const me = Number(myId);
  // Not a user: an id no user has
  const rewaerId = -1;
  return conversations
    .filter((conversation) => conversation.messages.length > 0)
    .map((conversation) => {
      const last = conversation.messages[conversation.messages.length - 1];
      const id = contactEntryId(conversation.id);
      return {
        id,
        status: "accepted",
        requesterId: me,
        isRequest: false,
        isWaiting: false,
        archived: conversation.resolved,
        user: {
          id: rewaerId,
          userName: CONTACT_USERNAME,
          firstName: CONTACT_USERNAME,
        },
        lastMessage: {
          id: last.id,
          conversationId: id,
          senderId: last.fromAdmin ? rewaerId : me,
          recipientId: last.fromAdmin ? me : rewaerId,
          text: last.text,
          read: last.read,
          createdAt: last.createdAt,
        },
        unreadCount: conversation.messages.filter((m) => m.fromAdmin && !m.read)
          .length,
      };
    });
};
