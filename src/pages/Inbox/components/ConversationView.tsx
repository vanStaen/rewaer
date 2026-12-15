import React, {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input, Modal, Spin } from "antd";
import type { TextAreaRef } from "antd/es/input/TextArea";
import {
  ArrowLeftOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  SendOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { getDisplayName } from "@pages/Profile/helpers/profileHelpers";
import { notifyError } from "@helpers/notifyError";
import { useReportContent } from "@hooks/useReportContent";
import { userStore } from "@stores/userStore/userStore.js";
import { confirmDialog } from "@helpers/confirmAction";
import {
  ConversationThread,
  MESSAGE_MAX_LENGTH,
  MessageData,
  getConversationWith,
  postAcceptRequest,
  postArchiveConversation,
  postHideLinkPreview,
  postMessage,
  postMessagesRead,
  postRefuseRequest,
} from "../messageApi";
import { formatMessageTime } from "../helpers/formatMessageDate";
import { renderMessageMarkdown } from "../helpers/messageMarkdown";
import { extractUrls } from "../helpers/messageLinks";
import { LinkPreview } from "./LinkPreview";
import { EmojiPicker } from "./EmojiPicker";

import { getProfilePath } from "@helpers/routes";
/** New messages are looked for this often, while a conversation is open */
export const REFRESH_CONVERSATION_IN_MILLISECONDS = 10000;

interface ConversationViewProps {
  userName: string;
  /** An archived conversation to read, instead of the open one */
  conversationId?: number;
  myId: number | null;
  /** Called when the list of conversations should be reloaded */
  onChange: () => void;
  /** Called once the request was refused (and the user blocked) */
  onRefused: () => void;
}

/** Messages with one user, and the form to write to them */
export const ConversationView: React.FC<ConversationViewProps> = ({
  userName,
  conversationId,
  myId,
  onChange,
  onRefused,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [thread, setThread] = useState<ConversationThread | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<
    "send" | "accept" | "refuse" | "archive" | null
  >(null);
  const [modal, contextHolder] = Modal.useModal();
  const { openReport, reportModal } = useReportContent();
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<TextAreaRef>(null);
  // Once the conversation is shown, a failed refresh keeps it on screen
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const data = await getConversationWith(userName, conversationId);
      setThread(data);
      setError(null);
      loadedRef.current = true;
      const hasUnread = data.messages.some(
        (m) => Number(m.recipientId) === Number(myId) && !m.read,
      );
      if (hasUnread) {
        await postMessagesRead(data.user.id);
        onChange();
      }
    } catch (e) {
      if (loadedRef.current) console.error(e);
      else setError(e);
    }
  }, [userName, conversationId, myId, onChange]);

  useEffect(() => {
    loadedRef.current = false;
    setThread(null);
    setError(null);
    setText("");
    load();
    const interval = setInterval(load, REFRESH_CONVERSATION_IN_MILLISECONDS);
    return () => clearInterval(interval);
  }, [load]);

  // Keep the last message in sight
  const messageCount = thread?.messages.length ?? 0;
  useLayoutEffect(() => {
    const container = messagesRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messageCount]);

  if (error) {
    return (
      <div className="inboxThread inboxThread--centered">
        <ErrorState error={error} onRetry={load} fullPage={false} />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="inboxThread inboxThread--centered">
        <Spin />
      </div>
    );
  }

  const { user, isRequest, isWaiting, isFriend, canWrite, messages } = thread;
  const isNew = thread.conversation === null;
  const isArchived = !!thread.conversation?.archived;
  const conversationPath = `/inbox/${encodeURIComponent(user.userName)}`;

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content || busy) return;
    setBusy("send");
    try {
      const result = await postMessage(user.id, content);
      if (result?.favoriteEmojis) {
        userStore.setFavoriteEmojis(result.favoriteEmojis);
      }
      setText("");
      await load();
      onChange();
    } catch (err) {
      console.error(err);
      notifyError(err);
    } finally {
      setBusy(null);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter goes to a new line
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  /** Puts the emoji where the cursor is, and the cursor after it */
  const insertEmoji = (emoji: string) => {
    const textarea = inputRef.current?.resizableTextArea?.textArea;
    const start = textarea?.selectionStart ?? text.length;
    const end = textarea?.selectionEnd ?? text.length;
    const next = text.slice(0, start) + emoji + text.slice(end);
    if (next.length > MESSAGE_MAX_LENGTH) return;
    setText(next);
    requestAnimationFrame(() => {
      const position = start + emoji.length;
      textarea?.focus();
      textarea?.setSelectionRange(position, position);
    });
  };

  const removePreview = async (messageId: number, url: string) => {
    const hide = (m: MessageData) =>
      m.id === messageId
        ? { ...m, hiddenLinkPreviews: [...(m.hiddenLinkPreviews ?? []), url] }
        : m;
    // Gone at once; back if the server refused
    setThread((current) =>
      current ? { ...current, messages: current.messages.map(hide) } : current,
    );
    try {
      await postHideLinkPreview(messageId, url);
    } catch (err) {
      console.error(err);
      notifyError(err);
      await load();
    }
  };

  const accept = async () => {
    setBusy("accept");
    try {
      await postAcceptRequest(user.id);
      await load();
      onChange();
    } catch (err) {
      console.error(err);
      notifyError(err);
    } finally {
      setBusy(null);
    }
  };

  const refuse = () =>
    confirmDialog(modal.confirm, {
      icon: <StopOutlined />,
      title: t("inbox.refuseConfirmTitle", { userName: user.userName }),
      content: t("inbox.refuseConfirmDescription"),
      okText: t("inbox.refuseAndBlock"),
      cancelText: t("report.cancel"),
      onOk: async () => {
        setBusy("refuse");
        try {
          await postRefuseRequest(user.id);
          onRefused();
        } catch (err) {
          console.error(err);
          notifyError(err);
        } finally {
          setBusy(null);
        }
      },
    });

  const archive = () =>
    confirmDialog(modal.confirm, {
      icon: <DeleteOutlined />,
      title: t("inbox.archiveConfirmTitle", { userName: user.userName }),
      content: t("inbox.archiveConfirmDescription"),
      okText: t("inbox.archive"),
      cancelText: t("report.cancel"),
      // can be read again, so not shown as destructive
      danger: false,
      onOk: async () => {
        setBusy("archive");
        try {
          const conversation = await postArchiveConversation(user.id);
          onChange();
          // Show it as it is now: archived
          navigate(`${conversationPath}/${conversation.id}`);
        } catch (err) {
          console.error(err);
          notifyError(err);
        } finally {
          setBusy(null);
        }
      },
    });

  const notice = isArchived
    ? null
    : !canWrite
      ? { icon: <StopOutlined />, text: t("inbox.cantWrite") }
      : isWaiting
        ? {
            icon: <ClockCircleOutlined />,
            text: t("inbox.waiting", { userName: user.userName }),
          }
        : isNew && !isFriend
          ? {
              icon: <InfoCircleOutlined />,
              text: t("inbox.firstMessageIsRequest", {
                userName: user.userName,
              }),
            }
          : null;

  return (
    <div
      className={`inboxThread ${isArchived ? "inboxThread--archived" : ""}`.trim()}
    >
      <header className="inboxThread__header">
        <button
          type="button"
          className="inboxThread__back"
          onClick={() => navigate("/inbox")}
          aria-label={t("inbox.back")}
        >
          <ArrowLeftOutlined />
        </button>
        <Link to={getProfilePath(user.userName)} className="inboxThread__user">
          <FriendAvatar friend={user} size={40} />
          <span className="inboxThread__names">
            <span className="inboxThread__name">
              {getDisplayName({ ...user, showLastName: true })}
            </span>
            <span className="inboxThread__userName">@{user.userName}</span>
          </span>
        </Link>
        {!isNew && !isArchived && (
          <button
            type="button"
            className="inboxThread__archive"
            onClick={archive}
            disabled={busy !== null}
            aria-label={t("inbox.archive")}
          >
            <DeleteOutlined />
            {/* the short text on small screens */}
            <span className="inboxThread__archiveLabel" aria-hidden="true">
              {t("inbox.archive")}
            </span>
            <span
              className="inboxThread__archiveLabel inboxThread__archiveLabel--short"
              aria-hidden="true"
            >
              {t("inbox.archiveShort")}
            </span>
          </button>
        )}
      </header>

      <div className="inboxThread__messages" ref={messagesRef}>
        {messages.length === 0 ? (
          <p className="inboxThread__noMessage">
            {t("inbox.startConversation", { userName: user.userName })}
          </p>
        ) : (
          <ul className="inboxThread__list">
            {messages.map((message) => {
              const mine = Number(message.senderId) === Number(myId);
              return (
                <li
                  key={message.id}
                  className={`inboxMessage ${
                    mine ? "inboxMessage--mine" : "inboxMessage--theirs"
                  }`}
                >
                  <div className="inboxMessage__bubble">
                    {renderMessageMarkdown(message.text)}
                  </div>
                  {extractUrls(message.text)
                    .filter((url) => !message.hiddenLinkPreviews?.includes(url))
                    .map((url) => (
                      <LinkPreview
                        key={url}
                        url={url}
                        onRemove={
                          mine
                            ? () => removePreview(message.id, url)
                            : undefined
                        }
                      />
                    ))}
                  <time
                    className="inboxMessage__date"
                    dateTime={String(message.createdAt)}
                  >
                    {formatMessageTime(message.createdAt)}
                  </time>
                  {!mine && (
                    <button
                      type="button"
                      className="inboxMessage__report"
                      onClick={() =>
                        openReport({
                          userId: user.id,
                          userName: user.userName,
                          element: { type: "message", id: message.id },
                        })
                      }
                    >
                      {t("report.reportContent")}
                    </button>
                  )}
                </li>
              );
            })}
            {isArchived && (
              <li className="inboxMessage inboxMessage--event">
                <span className="inboxMessage__event">
                  <DeleteOutlined />
                  {Number(thread.conversation?.archivedBy) === Number(myId)
                    ? t("inbox.archivedByYou")
                    : t("inbox.archivedBy", { userName: user.userName })}
                </span>
                {thread.conversation?.archivedAt && (
                  <time
                    className="inboxMessage__date"
                    dateTime={String(thread.conversation.archivedAt)}
                  >
                    {formatMessageTime(thread.conversation.archivedAt)}
                  </time>
                )}
              </li>
            )}
          </ul>
        )}
      </div>

      {isArchived ? (
        <p className="inboxThread__notice">
          <DeleteOutlined />
          <span>{t("inbox.archivedNotice")}</span>
        </p>
      ) : isRequest ? (
        <div className="inboxThread__request">
          <p className="inboxThread__requestText">
            {t("inbox.requestDescription", { userName: user.userName })}
          </p>
          <div className="inboxThread__requestActions">
            <button
              type="button"
              className="inboxThread__button inboxThread__button--primary"
              onClick={accept}
              disabled={busy !== null}
            >
              <CheckOutlined />
              {t("inbox.accept")}
            </button>
            <button
              type="button"
              className="inboxThread__button inboxThread__button--danger"
              onClick={refuse}
              disabled={busy !== null}
            >
              <StopOutlined />
              {t("inbox.refuseAndBlock")}
            </button>
          </div>
        </div>
      ) : (
        <>
          {notice && (
            <p className="inboxThread__notice">
              {notice.icon}
              <span>{notice.text}</span>
            </p>
          )}
          {canWrite && (
            <form className="inboxThread__composer" onSubmit={send}>
              <EmojiPicker onPick={insertEmoji} disabled={busy === "send"} />
              <Input.TextArea
                ref={inputRef}
                className="inboxThread__input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t("inbox.placeholder")}
                aria-label={t("inbox.placeholder")}
                autoSize={{ minRows: 1, maxRows: 6 }}
                maxLength={MESSAGE_MAX_LENGTH}
                disabled={busy === "send"}
              />
              <button
                type="submit"
                className="inboxThread__send"
                disabled={!text.trim() || busy !== null}
                aria-label={t("inbox.send")}
                title={t("inbox.send")}
              >
                <SendOutlined />
              </button>
            </form>
          )}
        </>
      )}
      {contextHolder}
      {reportModal}
    </div>
  );
};
