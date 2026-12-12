import React from "react";
import { Link } from "react-router-dom";
import { MailOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { ConversationListEntry } from "../messageApi";
import { CONTACT_USERNAME } from "../contactApi";
import { RewaerAvatar } from "./RewaerAvatar";
import { formatMessageDate } from "../helpers/formatMessageDate";
import { stripMessageMarkdown } from "../helpers/messageMarkdown";

interface ConversationListProps {
  conversations: ConversationListEntry[];
  selectedUserName?: string;
  /** The archived conversation that is open, if any */
  selectedConversationId?: number;
  myId: number | null;
}

/**
 * Conversations of the user: message requests first, then the others, then
 * the archived ones
 */
export const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  selectedUserName,
  selectedConversationId,
  myId,
}) => {
  const { t } = useTranslation();
  const open = conversations.filter((c) => !c.archived);
  const requests = open.filter((c) => c.isRequest);
  const others = open.filter((c) => !c.isRequest);
  const archived = conversations.filter((c) => c.archived);

  if (conversations.length === 0) {
    return (
      <div className="inbox__empty">
        <MailOutlined className="inbox__emptyIcon" />
        <h2 className="inbox__emptyTitle">{t("inbox.emptyTitle")}</h2>
        <p className="inbox__emptyDescription">{t("inbox.emptyDescription")}</p>
      </div>
    );
  }

  const renderEntry = (conversation: ConversationListEntry) => {
    const { user, lastMessage, unreadCount } = conversation;
    const isArchived = !!conversation.archived;
    const isContact = conversation.id < 0 && user.userName === CONTACT_USERNAME;
    // An archived conversation has its own page; a resolved conversation
    // with rewaer too (its entry id is minus its own)
    const archivedId = !isArchived
      ? undefined
      : isContact
        ? -conversation.id
        : conversation.id;
    const isSelected =
      user.userName === selectedUserName &&
      archivedId === selectedConversationId;
    const fromMe = Number(lastMessage.senderId) === Number(myId);
    return (
      <li key={conversation.id}>
        <Link
          to={`/inbox/${encodeURIComponent(user.userName)}${
            archivedId === undefined ? "" : `/${archivedId}`
          }`}
          className={[
            "inboxEntry",
            isSelected && "inboxEntry--selected",
            unreadCount > 0 && "inboxEntry--unread",
            isArchived && "inboxEntry--archived",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-current={isSelected ? "page" : undefined}
        >
          {isContact ? (
            <RewaerAvatar size={44} />
          ) : (
            <FriendAvatar friend={user} size={44} />
          )}
          <span className="inboxEntry__body">
            <span className="inboxEntry__top">
              <span className="inboxEntry__name">@{user.userName}</span>
              <span className="inboxEntry__date">
                {formatMessageDate(lastMessage.createdAt)}
              </span>
            </span>
            <span className="inboxEntry__bottom">
              <span className="inboxEntry__preview">
                {fromMe && `${t("inbox.you")}: `}
                {stripMessageMarkdown(lastMessage.text)}
              </span>
              {unreadCount > 0 && (
                <span
                  className="inboxEntry__count"
                  aria-label={t("inbox.unreadCount", { count: unreadCount })}
                >
                  {unreadCount}
                </span>
              )}
            </span>
            {isArchived && (
              <span className="inboxEntry__status">
                {isContact
                  ? t("inbox.contact.resolvedShort")
                  : t("inbox.archivedShort")}
              </span>
            )}
            {conversation.isWaiting && (
              <span className="inboxEntry__status">
                {t("inbox.waitingShort")}
              </span>
            )}
          </span>
        </Link>
      </li>
    );
  };

  return (
    <div className="inbox__sections">
      {requests.length > 0 && (
        <section className="inbox__section">
          <h2 className="inbox__sectionTitle">
            {t("inbox.requests")}
            <span className="inbox__count">{requests.length}</span>
          </h2>
          <ul className="inbox__list">{requests.map(renderEntry)}</ul>
        </section>
      )}
      {others.length > 0 && (
        <section className="inbox__section">
          {requests.length > 0 && (
            <h2 className="inbox__sectionTitle">{t("inbox.conversations")}</h2>
          )}
          <ul className="inbox__list">{others.map(renderEntry)}</ul>
        </section>
      )}
      {archived.length > 0 && (
        <section className="inbox__section">
          <h2 className="inbox__sectionTitle">{t("inbox.archived")}</h2>
          <ul className="inbox__list">{archived.map(renderEntry)}</ul>
        </section>
      )}
    </div>
  );
};
