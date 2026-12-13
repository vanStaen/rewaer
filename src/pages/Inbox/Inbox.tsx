import React, { useCallback, useEffect, useState } from "react";
import { MessageOutlined } from "@ant-design/icons";
import { Spin } from "antd";
import { observer } from "mobx-react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore";
import { userStore } from "@stores/userStore/userStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ConversationListEntry, getConversations } from "./messageApi";
import {
  CONTACT_USERNAME,
  contactListEntries,
  getContactConversations,
} from "./contactApi";
import { ContactView } from "./components/ContactView";
import { ConversationList } from "./components/ConversationList";
import { NewConversation } from "./components/NewConversation";
import {
  ConversationView,
  REFRESH_CONVERSATION_IN_MILLISECONDS,
} from "./components/ConversationView";

import "./Inbox.less";

/**
 * Messages between users: the conversations on the left, the open one on
 * the right (/inbox/:userName). On small screens, one at a time.
 */
export const Inbox: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const params = useParams<{ userName?: string; conversationId?: string }>();
  const { userName } = params;
  // An archived conversation (/inbox/:userName/:conversationId)
  const parsedId = Number(params.conversationId);
  const conversationId =
    Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined;
  const [conversations, setConversations] = useState<
    ConversationListEntry[] | null
  >(null);
  const [error, setError] = useState<unknown>(null);

  const loadConversations = useCallback(async () => {
    try {
      const [list, contact] = await Promise.all([
        getConversations(),
        // The conversations with rewaer are not needed to show the others
        getContactConversations().catch(() => []),
      ]);
      const contactEntries = contactListEntries(contact, userStore.id);
      setConversations(
        contactEntries.length
          ? [...list, ...contactEntries].sort(
              (a, b) =>
                new Date(b.lastMessage.createdAt).getTime() -
                new Date(a.lastMessage.createdAt).getTime(),
            )
          : list,
      );
      setError(null);
    } catch (e) {
      setError(e);
    }
    pageStore.fetchUnreadMessagesCount();
  }, []);

  useEffect(() => {
    pageStore.setMenuSelected("inbox");
  }, []);

  useEffect(() => {
    if (!authStore.hasAccess) return;
    loadConversations();
    const interval = setInterval(
      loadConversations,
      REFRESH_CONVERSATION_IN_MILLISECONDS,
    );
    return () => clearInterval(interval);
  }, [authStore.hasAccess, loadConversations]);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      navigate("/");
    }
  }, [authStore.hasAccess, authStore.isCheckingAccess, navigate]);

  const handleRefused = useCallback(() => {
    userStore.fetchBlockedUsers?.();
    loadConversations();
    navigate("/inbox");
  }, [loadConversations, navigate]);

  const isMe =
    !!userName && !!userStore.userName && userName === userStore.userName;

  return (
    <div className="inbox__main">
      <div className="inbox">
        <header className="inbox__header">
          <h1 className="inbox__title">{t("inbox.title")}</h1>
          <p className="inbox__subtitle">{t("inbox.subtitle")}</p>
        </header>

        <div
          className={`inbox__layout ${
            userName ? "inbox__layout--thread" : ""
          }`.trim()}
        >
          <aside className="inbox__sidebar" aria-label={t("inbox.title")}>
            <NewConversation />
            {error && conversations === null ? (
              <ErrorState
                error={error}
                onRetry={loadConversations}
                fullPage={false}
              />
            ) : conversations === null ? (
              <div className="inbox__loading">
                <Spin />
              </div>
            ) : (
              <ConversationList
                conversations={conversations}
                selectedUserName={userName}
                selectedConversationId={conversationId}
                myId={userStore.id}
              />
            )}
          </aside>

          <section className="inbox__content">
            {userName === CONTACT_USERNAME && authStore.hasAccess ? (
              <ContactView
                key={conversationId ?? "open"}
                conversationId={conversationId}
                onChange={loadConversations}
              />
            ) : userName && !isMe && authStore.hasAccess ? (
              <ConversationView
                key={`${userName}/${conversationId ?? ""}`}
                userName={userName}
                conversationId={conversationId}
                myId={userStore.id}
                onChange={loadConversations}
                onRefused={handleRefused}
              />
            ) : (
              <div className="inbox__placeholder">
                <MessageOutlined className="inbox__placeholderIcon" />
                <p>
                  {isMe ? t("inbox.cantWriteToYourself") : t("inbox.select")}
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
});
