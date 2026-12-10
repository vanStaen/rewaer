import React, { useCallback, useEffect, useState } from "react";
import { Alert, Avatar, Button, Empty, Input, Spin, message } from "antd";
import { MailOutlined, SendOutlined, UserOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";

import { getProfilePath } from "@helpers/routes";
import { AdminContact, ContactThread } from "../adminTypes";
import {
  fetchAdminContact,
  markContactThreadRead,
  replyToContact,
} from "../contact";
import { formatDate } from "../helpers/format";

const MESSAGE_MAX_LENGTH = 2000;

const threadName = (thread: ContactThread): string =>
  thread.user
    ? thread.user.userName
      ? `@${thread.user.userName}`
      : `Deleted account (#${thread.user.id})`
    : (thread.visitor?.name ?? "Visitor");

const AVATAR_SIZE = 36;

/** The avatar of the user; an initial for a visitor, an icon for a deleted account */
const ThreadAvatar: React.FC<{ thread: ContactThread }> = ({ thread }) => {
  if (thread.user?.userName) {
    return (
      <FriendAvatar
        friend={{
          id: thread.user.id,
          userName: thread.user.userName,
          avatar: thread.user.avatar,
        }}
        size={AVATAR_SIZE}
      />
    );
  }
  if (thread.visitor?.name) {
    return (
      <Avatar size={AVATAR_SIZE}>
        {thread.visitor.name.charAt(0).toUpperCase()}
      </Avatar>
    );
  }
  return <Avatar size={AVATAR_SIZE} icon={<UserOutlined />} />;
};

const formatTime = (iso: string) =>
  `${formatDate(iso)}, ${new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

interface ContactTabProps {
  /** Called with the number of unread messages, once loaded */
  onUnreadCount?: (count: number) => void;
}

/**
 * Messages written to "rewaer" from the contact link: users are answered
 * here (it shows in their inbox), visitors by email.
 */
export const ContactTab: React.FC<ContactTabProps> = ({ onUnreadCount }) => {
  const [data, setData] = useState<AdminContact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const contact = await fetchAdminContact();
      setData(contact);
      onUnreadCount?.(contact.unreadCount);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [onUnreadCount]);

  useEffect(() => {
    load();
  }, [load]);

  const select = async (thread: ContactThread) => {
    setSelectedKey(thread.key);
    setReply("");
    if (thread.unreadCount > 0) {
      try {
        await markContactThreadRead(thread.key);
        await load();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const selected = data?.threads.find((t) => t.key === selectedKey) ?? null;

  const send = async () => {
    const text = reply.trim();
    if (!selected?.user || !text) return;
    setSending(true);
    try {
      await replyToContact(selected.user.id, text);
      setReply("");
      await load();
    } catch (e) {
      message.error(
        e instanceof Error ? e.message : "The answer could not be sent",
      );
    } finally {
      setSending(false);
    }
  };

  if (error) {
    return (
      <Alert
        className="admin__error"
        type="error"
        showIcon
        message="The contact messages could not be loaded"
        description={error}
        action={
          <Button size="small" onClick={load}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!data) {
    return (
      <div className="admin__loading">
        <Spin />
      </div>
    );
  }

  if (data.threads.length === 0) {
    return <Empty description="No contact message yet" />;
  }

  return (
    <div className="contactTab">
      <ul className="contactTab__threads" aria-label="Contact threads">
        {data.threads.map((thread) => {
          const last = thread.messages[thread.messages.length - 1];
          return (
            <li key={thread.key}>
              <button
                type="button"
                className={[
                  "contactTab__thread",
                  thread.key === selectedKey && "contactTab__thread--selected",
                  thread.unreadCount > 0 && "contactTab__thread--unread",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-current={thread.key === selectedKey ? "true" : undefined}
                onClick={() => select(thread)}
              >
                <span className="contactTab__avatar" aria-hidden="true">
                  <ThreadAvatar thread={thread} />
                </span>
                <span className="contactTab__threadBody">
                  <span className="contactTab__threadTop">
                    <span className="contactTab__threadName">
                      {threadName(thread)}
                    </span>
                    {thread.unreadCount > 0 && (
                      <span className="contactTab__count">
                        {thread.unreadCount}
                      </span>
                    )}
                  </span>
                  <span className="contactTab__threadMeta">
                    {thread.visitor
                      ? `Visitor · ${thread.visitor.email}`
                      : "User"}
                    {" · "}
                    {formatDate(last.createdAt)}
                  </span>
                  <span className="contactTab__preview">
                    {last.fromAdmin && "You: "}
                    {last.text}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <section className="contactTab__view">
        {!selected ? (
          <p className="contactTab__placeholder">Select a thread to read it.</p>
        ) : (
          <>
            <header className="contactTab__header">
              <h2 className="contactTab__title">
                {selected.user?.userName ? (
                  <Link to={getProfilePath(selected.user.userName)}>
                    {threadName(selected)}
                  </Link>
                ) : (
                  threadName(selected)
                )}
              </h2>
              {selected.visitor && (
                <span className="contactTab__email">
                  {selected.visitor.email}
                </span>
              )}
            </header>

            <ul className="contactTab__messages">
              {selected.messages.map((m) => (
                <li
                  key={m.id}
                  className={`contactTab__message${
                    m.fromAdmin ? " contactTab__message--mine" : ""
                  }`}
                >
                  <div className="contactTab__bubble">{m.text}</div>
                  <time className="contactTab__date" dateTime={m.createdAt}>
                    {formatTime(m.createdAt)}
                  </time>
                </li>
              ))}
            </ul>

            {selected.user ? (
              <div className="contactTab__reply">
                <Input.TextArea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={`Answer as rewaer (shown in ${threadName(
                    selected,
                  )}'s inbox)`}
                  aria-label="Answer"
                  autoSize={{ minRows: 2, maxRows: 8 }}
                  maxLength={MESSAGE_MAX_LENGTH}
                  disabled={sending || !selected.user.userName}
                />
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={send}
                  loading={sending}
                  disabled={!reply.trim() || !selected.user.userName}
                >
                  Send
                </Button>
              </div>
            ) : (
              selected.visitor && (
                <div className="contactTab__reply">
                  <Button
                    icon={<MailOutlined />}
                    href={`mailto:${selected.visitor.email}?subject=${encodeURIComponent(
                      "Re: your message to rewaer",
                    )}`}
                  >
                    Answer by email
                  </Button>
                </div>
              )
            )}
          </>
        )}
      </section>
    </div>
  );
};
