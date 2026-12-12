import { Op } from "sequelize";

/** The user or visitor a message without conversation was written with */
const ownerOf = (message) =>
  message.userId
    ? { userId: Number(message.userId), visitorEmail: null }
    : { userId: null, visitorEmail: message.visitorEmail };

const ownerKey = (owner) =>
  owner.userId ? `user-${owner.userId}` : `visitor-${owner.visitorEmail}`;

/**
 * The messages of one user or visitor, oldest first, split in
 * conversations: before the conversations, the team marked messages as
 * resolved, and a message written after a resolved one started anew.
 */
export const splitInConversations = (messages) => {
  const conversations = [];
  let current = null;
  for (const message of messages) {
    if (!current || (current.resolved && !message.resolved)) {
      current = { resolved: !!message.resolved, messages: [] };
      conversations.push(current);
    }
    current.messages.push(message);
  }
  return conversations;
};

/**
 * Puts the contact messages written before the conversations existed in
 * conversations: per user or visitor, one per resolved stretch, and the
 * newer messages in an open one. Messages a user or visitor wrote after
 * their open conversation was created join it. Idempotent: only messages
 * without a conversation are touched. Returns how many conversations were
 * created.
 */
export const attachContactConversations = async (
  Contactmessage,
  Contactconversation,
) => {
  const messages = await Contactmessage.findAll({
    where: { conversationId: null },
    order: [
      ["createdAt", "ASC"],
      ["id", "ASC"],
    ],
  });
  const byOwner = new Map();
  for (const message of messages) {
    const owner = ownerOf(message);
    if (!owner.userId && !owner.visitorEmail) continue;
    const key = ownerKey(owner);
    if (!byOwner.has(key)) byOwner.set(key, { owner, messages: [] });
    byOwner.get(key).messages.push(message);
  }

  let created = 0;
  for (const { owner, messages: owned } of byOwner.values()) {
    const parts = splitInConversations(owned);
    for (const part of parts) {
      const last = part.messages.at(-1);
      // An open stretch joins the open conversation, if there is one
      const conversation =
        (!part.resolved &&
          (await Contactconversation.findOne({
            where: { ...owner, resolvedAt: null },
          }))) ||
        (created++,
        await Contactconversation.create({
          ...owner,
          resolvedAt: part.resolved ? (last.updatedAt ?? last.createdAt) : null,
        }));
      await Contactmessage.update(
        { conversationId: conversation.id },
        { where: { id: { [Op.in]: part.messages.map((m) => m.id) } } },
      );
    }
  }
  return created;
};
