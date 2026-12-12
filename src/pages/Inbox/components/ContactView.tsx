import React, {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Input, Spin } from "antd";
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
  SendOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ErrorState } from "@components/ErrorState/ErrorState";
import { notifyError } from "@helpers/notifyError";
import {
  CONTACT_MESSAGE_MAX_LENGTH,
  CONTACT_USERNAME,
  ContactLinkState,
  ContactMessage,
  getContactThread,
  isContactResolved,
  postContactMessage,
  postContactRead,
  postVisitorContactMessage,
  splitContactThread,
} from "../contactApi";
import { formatMessageTime } from "../helpers/formatMessageDate";
import { renderMessageMarkdown } from "../helpers/messageMarkdown";
import { REFRESH_CONVERSATION_IN_MILLISECONDS } from "./ConversationView";
import { RewaerAvatar } from "./RewaerAvatar";

import "./ContactView.less";

// eslint-disable-next-line no-useless-escape
const REGEX_EMAIL = /^\w+([\.+-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/;

interface ContactViewProps {
  /** A visitor gives a name and an email, and is answered by email */
  isVisitor?: boolean;
  /** Called when the list of conversations should be reloaded */
  onChange?: () => void;
}

/**
 * The conversation with "rewaer": the team. Looks like any conversation of
 * the inbox, but the messages go to the admin page, not to a user.
 */
export const ContactView: React.FC<ContactViewProps> = ({
  isVisitor = false,
  onChange,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Opened from the "Contact" link: a resolved conversation is over, a new
  // one starts
  const startNew = !!(useLocation().state as ContactLinkState | null)
    ?.newContactConversation;
  // Visitors only see the messages they sent from this page
  const [messages, setMessages] = useState<ContactMessage[] | null>(
    isVisitor ? [] : null,
  );
  const [error, setError] = useState<unknown>(null);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (isVisitor) return;
    try {
      const data = await getContactThread();
      setMessages(data);
      setError(null);
      loadedRef.current = true;
      if (data.some((m) => m.fromAdmin && !m.read)) {
        await postContactRead();
        onChange?.();
      }
    } catch (e) {
      if (loadedRef.current) console.error(e);
      else setError(e);
    }
  }, [isVisitor, onChange]);

  useEffect(() => {
    if (isVisitor) return;
    load();
    const interval = setInterval(load, REFRESH_CONVERSATION_IN_MILLISECONDS);
    return () => clearInterval(interval);
  }, [isVisitor, load]);

  // Keep the last message in sight
  const messageCount = messages?.length ?? 0;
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

  if (!messages) {
    return (
      <div className="inboxThread inboxThread--centered">
        <Spin />
      </div>
    );
  }

  const visitorReady =
    !isVisitor || (name.trim() !== "" && REGEX_EMAIL.test(email.trim()));

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content || busy || !visitorReady) return;
    setBusy(true);
    try {
      if (isVisitor) {
        const message = await postVisitorContactMessage({
          name: name.trim(),
          email: email.trim(),
          text: content,
          honeypot,
        });
        setMessages((current) => [...(current ?? []), message]);
      } else {
        await postContactMessage(content);
        await load();
        onChange?.();
      }
      setText("");
    } catch (err) {
      console.error(err);
      notifyError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter goes to a new line
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const sentByVisitor = isVisitor && messages.length > 0;
  // The conversations resolved before are hidden, until asked for
  const { earlier, current } = splitContactThread(
    messages,
    !isVisitor && startNew,
  );
  // Washed out and read only, like an archived conversation
  const isResolved = !isVisitor && isContactResolved(current);

  const renderMessage = (message: ContactMessage, isEarlier = false) => (
    <li
      key={message.id}
      className={[
        "inboxMessage",
        message.fromAdmin ? "inboxMessage--theirs" : "inboxMessage--mine",
        isEarlier ? "contactView__earlier" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="inboxMessage__bubble">
        {renderMessageMarkdown(message.text)}
      </div>
      <time className="inboxMessage__date" dateTime={String(message.createdAt)}>
        {formatMessageTime(message.createdAt)}
      </time>
    </li>
  );

  const resolvedEvent = (key: string) => (
    <li key={key} className="inboxMessage inboxMessage--event">
      <span className="inboxMessage__event">
        <CheckCircleOutlined />
        {t("inbox.contact.resolved")}
      </span>
    </li>
  );

  return (
    <div
      className={`inboxThread contactView ${
        isResolved ? "inboxThread--archived" : ""
      }`.trim()}
    >
      <header className="inboxThread__header">
        {!isVisitor && (
          <button
            type="button"
            className="inboxThread__back"
            onClick={() => navigate("/inbox")}
            aria-label={t("inbox.back")}
          >
            <ArrowLeftOutlined />
          </button>
        )}
        <div className="inboxThread__user contactView__user">
          <RewaerAvatar size={40} />
          <span className="inboxThread__names">
            <span className="inboxThread__name">{CONTACT_USERNAME}</span>
            <span className="inboxThread__userName">
              {t("inbox.contact.subtitle")}
            </span>
          </span>
        </div>
      </header>

      <div className="inboxThread__messages" ref={messagesRef}>
        {earlier.length > 0 && (
          <button
            type="button"
            className="contactView__toggleEarlier"
            onClick={() => setShowEarlier((shown) => !shown)}
            aria-expanded={showEarlier}
          >
            {showEarlier
              ? t("inbox.contact.hideEarlier")
              : t("inbox.contact.showEarlier")}
          </button>
        )}
        {(showEarlier && earlier.length > 0) || current.length > 0 ? (
          <ul className="inboxThread__list">
            {showEarlier && earlier.map((m) => renderMessage(m, true))}
            {showEarlier && earlier.length > 0 && resolvedEvent("earlier")}
            {current.map((m) => renderMessage(m))}
            {isResolved && resolvedEvent("current")}
          </ul>
        ) : null}
        {current.length === 0 && (
          <p className="inboxThread__noMessage">{t("inbox.contact.intro")}</p>
        )}
      </div>

      <p className="inboxThread__notice">
        <InfoCircleOutlined />
        <span>
          {isResolved
            ? t("inbox.contact.resolvedNotice")
            : sentByVisitor
              ? t("inbox.contact.sentByEmail")
              : isVisitor
                ? t("inbox.contact.visitorNotice")
                : t("inbox.contact.notice")}
        </span>
      </p>

      {/* Resolved: read only */}
      {!isResolved && (
        <form className="contactView__form" onSubmit={send}>
          {isVisitor && (
            <div className="contactView__fields">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("inbox.contact.name")}
                aria-label={t("inbox.contact.name")}
                autoComplete="name"
                maxLength={100}
                disabled={busy}
              />
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("inbox.contact.email")}
                aria-label={t("inbox.contact.email")}
                autoComplete="email"
                maxLength={254}
                disabled={busy}
              />
              {/* Invisible to humans: only bots fill it */}
              <input
                className="contactView__honeypot"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>
          )}
          <div className="inboxThread__composer contactView__composer">
            <Input.TextArea
              className="inboxThread__input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("inbox.placeholder")}
              aria-label={t("inbox.placeholder")}
              autoSize={{ minRows: 1, maxRows: 6 }}
              maxLength={CONTACT_MESSAGE_MAX_LENGTH}
              disabled={busy}
            />
            <button
              type="submit"
              className="inboxThread__send"
              disabled={!text.trim() || !visitorReady || busy}
              aria-label={t("inbox.send")}
              title={t("inbox.send")}
            >
              <SendOutlined />
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
