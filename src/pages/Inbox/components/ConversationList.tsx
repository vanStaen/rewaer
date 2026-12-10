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
  myId: number | null;
}

/** Conversations of the user: message requests first, then the others */
export const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  selectedUserName,
  myId,
}) => {
  const { t } = useTranslation();
  const requests = conversations.filter((c) => c.isRequest);
  const others = conversations.filter((c) => !c.isRequest);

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
    const isSelected = user.userName === selectedUserName;
    const fromMe = Number(lastMessage.senderId) === Number(myId);
    return (
      <li key={conversation.id}>
        <Link
          to={`/inbox/${encodeURIComponent(user.userName)}`}
          className={[
            "inboxEntry",
            isSelected && "inboxEntry--selected",
            unreadCount > 0 && "inboxEntry--unread",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-current={isSelected ? "page" : undefined}
        >
          {conversation.id < 0 && user.userName === CONTACT_USERNAME ? (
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
    </div>
  );
};
