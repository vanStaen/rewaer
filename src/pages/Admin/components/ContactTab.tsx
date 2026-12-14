import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Empty,
  Input,
  Segmented,
  Spin,
  message,
} from "antd";
import {
  CheckCircleOutlined,
  CheckOutlined,
  DeleteOutlined,
  EditOutlined,
  MailOutlined,
  SendOutlined,
  UndoOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Link } from "react-router-dom";

import { Confirm } from "@components/Confirm/Confirm";
import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";

import { getProfilePath } from "@helpers/routes";
import {
  AdminContact,
  ContactThread,
  ContactThreadMessage,
} from "../adminTypes";
import {
  deleteContactMessage,
  editContactMessage,
  fetchAdminContact,
  markContactThreadRead,
  replyToContact,
  setContactThreadResolved,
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

/** The conversations listed: still to handle, or resolved */
type ThreadFilter = "open" | "resolved";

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
  const [resolving, setResolving] = useState(false);
  const [filter, setFilter] = useState<ThreadFilter>("open");
  // The message being edited, and its new text
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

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

  const cancelEdit = () => {
    setEditingId(null);
    setEditText("");
  };

  const select = async (thread: ContactThread) => {
    setSelectedKey(thread.key);
    setReply("");
    cancelEdit();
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
  const openThreads = data?.threads.filter((t) => !t.resolved) ?? [];
  const resolvedThreads = data?.threads.filter((t) => t.resolved) ?? [];
  const threads = filter === "open" ? openThreads : resolvedThreads;

  const changeFilter = (next: ThreadFilter) => {
    setFilter(next);
    setSelectedKey(null);
    setReply("");
    cancelEdit();
  };

  const startEdit = (m: ContactThreadMessage) => {
    setEditingId(m.id);
    setEditText(m.text);
  };

  const saveEdit = async () => {
    const text = editText.trim();
    if (editingId === null || !text) return;
    setSavingEdit(true);
    try {
      await editContactMessage(editingId, text);
      cancelEdit();
      await load();
    } catch (e) {
      message.error(
        e instanceof Error ? e.message : "The message could not be edited",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  // Deleting the last message of a thread takes the thread away
  const removeMessage = async (id: number) => {
    try {
      await deleteContactMessage(id);
      if (editingId === id) cancelEdit();
      await load();
      message.success("Message deleted");
    } catch (e) {
      message.error(
        e instanceof Error ? e.message : "The message could not be deleted",
      );
    }
  };

  const send = async () => {
    const text = reply.trim();
    if (!selected?.user || !text) return;
    setSending(true);
    try {
      await replyToContact(selected.id, text);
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

  // Resolving takes the conversation off the open list; reopening brings
  // it back there, still open on the right
  const toggleResolved = async () => {
    if (!selected) return;
    const resolved = !selected.resolved;
    setResolving(true);
    try {
      await setContactThreadResolved(selected.key, resolved);
      if (resolved) {
        setSelectedKey(null);
        message.success(`${threadName(selected)}: marked as resolved`);
      } else {
        setFilter("open");
      }
      await load();
    } catch (e) {
      message.error(
        e instanceof Error ? e.message : "The thread could not be updated",
      );
    } finally {
      setResolving(false);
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
      <div className="contactTab__side">
        <Segmented<ThreadFilter>
          block
          value={filter}
          onChange={changeFilter}
          options={[
            { value: "open", label: `Open (${openThreads.length})` },
            {
              value: "resolved",
              label: `Resolved (${resolvedThreads.length})`,
            },
          ]}
        />
        {threads.length === 0 ? (
          <p className="contactTab__none">
            {filter === "open"
              ? "No open conversation: all resolved."
              : "No resolved conversation yet."}
          </p>
        ) : (
          <ul className="contactTab__threads" aria-label="Contact threads">
            {threads.map((thread) => {
              const last = thread.messages[thread.messages.length - 1];
              return (
                <li key={thread.key}>
                  <button
                    type="button"
                    className={[
                      "contactTab__thread",
                      thread.key === selectedKey &&
                        "contactTab__thread--selected",
                      thread.unreadCount > 0 && "contactTab__thread--unread",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-current={
                      thread.key === selectedKey ? "true" : undefined
                    }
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
        )}
      </div>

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
              <Button
                className="contactTab__resolve"
                size="small"
                icon={selected.resolved ? <UndoOutlined /> : <CheckOutlined />}
                onClick={toggleResolved}
                loading={resolving}
              >
                {selected.resolved ? "Reopen" : "Mark as resolved"}
              </Button>
            </header>

            <ul className="contactTab__messages">
              {selected.messages.map((m) => (
                <li
                  key={m.id}
                  className={`contactTab__message${
                    m.fromAdmin ? " contactTab__message--mine" : ""
                  }`}
                >
                  {editingId === m.id ? (
                    <div className="contactTab__edit">
                      <Input.TextArea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") cancelEdit();
                        }}
                        aria-label="Edit the message"
                        autoSize={{ minRows: 2, maxRows: 8 }}
                        maxLength={MESSAGE_MAX_LENGTH}
                        disabled={savingEdit}
                        autoFocus
                      />
                      <div className="contactTab__editActions">
                        <Button
                          size="small"
                          onClick={cancelEdit}
                          disabled={savingEdit}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          onClick={saveEdit}
                          loading={savingEdit}
                          disabled={
                            !editText.trim() || editText.trim() === m.text
                          }
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="contactTab__row">
                      {m.fromAdmin && (
                        <div
                          className="contactTab__actions"
                          role="group"
                          aria-label="Message actions"
                        >
                          <Button
                            type="text"
                            size="small"
                            shape="circle"
                            icon={<EditOutlined />}
                            aria-label="Edit message"
                            title="Edit"
                            onClick={() => startEdit(m)}
                          />
                          <Confirm
                            icon={<DeleteOutlined />}
                            title="Delete this answer?"
                            description="It is also taken out of the user's inbox. This can't be undone."
                            okText="Delete"
                            cancelText="Cancel"
                            onConfirm={() => removeMessage(m.id)}
                          >
                            <Button
                              type="text"
                              size="small"
                              shape="circle"
                              danger
                              icon={<DeleteOutlined />}
                              aria-label="Delete message"
                              title="Delete"
                            />
                          </Confirm>
                        </div>
                      )}
                      <div className="contactTab__bubble">{m.text}</div>
                    </div>
                  )}
                  <time className="contactTab__date" dateTime={m.createdAt}>
                    {formatTime(m.createdAt)}
                  </time>
                </li>
              ))}
            </ul>

            {selected.user && selected.resolved ? (
              <div className="contactTab__resolvedNote" role="status">
                <CheckCircleOutlined className="contactTab__resolvedIcon" />
                <span className="contactTab__resolvedText">
                  <strong>Resolved.</strong> Reopen the conversation to answer
                  in it. If the user writes again, a new conversation starts.
                </span>
                <Button
                  size="small"
                  icon={<UndoOutlined />}
                  onClick={toggleResolved}
                  loading={resolving}
                >
                  Reopen
                </Button>
              </div>
            ) : selected.user ? (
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
