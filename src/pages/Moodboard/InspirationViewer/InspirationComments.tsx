import React, { useCallback, useEffect, useRef, useState } from "react";
import { Button, Input, Popconfirm, Spin } from "antd";
import {
  CloseOutlined,
  DeleteOutlined,
  MessageOutlined,
  SendOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { notifyError } from "@helpers/notifyError";
import {
  COMMENT_MAX_LENGTH,
  Inspiration,
  InspirationComment,
} from "@type/inspirationTypes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { addComment, deleteComment, fetchComments } from "../moodboardApi";
import { formatRelativeTime } from "../helpers/relativeTime";

interface InspirationCommentsProps {
  inspiration: Inspiration;
  language: Language;
  /** The logged-in user, author of the new comments */
  me: {
    id: number | string | null;
    userName: string | null;
    avatar?: string | null;
  };
  /** The number of comments changed (added or deleted) */
  onCountChange: (inspirationId: Inspiration["id"], count: number) => void;
  onClose: () => void;
}

/**
 * The comments of an inspiration, with the field to add one: the side
 * panel of the inspiration viewer.
 */
export const InspirationComments: React.FC<InspirationCommentsProps> = ({
  inspiration,
  language,
  me,
  onCountChange,
  onClose,
}) => {
  const { t } = useTranslation();
  const [comments, setComments] = useState<InspirationComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [deletingId, setDeletingId] = useState<InspirationComment["id"] | null>(
    null,
  );
  const listRef = useRef<HTMLOListElement>(null);
  const inspirationId = inspiration.id;
  // Ignore the answers for an inspiration that is no longer shown
  const currentId = useRef(inspirationId);
  currentId.current = inspirationId;

  const scrollToEnd = () => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  };

  const load = useCallback(async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const result = await fetchComments(inspirationId);
      if (currentId.current !== inspirationId) return;
      setComments(result);
      onCountChange(inspirationId, result.length);
      requestAnimationFrame(scrollToEnd);
    } catch (err) {
      console.error(err);
      if (currentId.current !== inspirationId) return;
      setHasError(true);
    }
    setIsLoading(false);
  }, [inspirationId]);

  useEffect(() => {
    setComments([]);
    setDraft("");
    load();
  }, [load]);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || isSending) return;
    setIsSending(true);
    try {
      const comment = await addComment(inspirationId, text);
      if (currentId.current === inspirationId) {
        const next = [...comments, comment];
        setComments(next);
        setDraft("");
        onCountChange(inspirationId, next.length);
        requestAnimationFrame(scrollToEnd);
      }
    } catch (err) {
      notifyError(err, t("moodboard.viewer.commentFailed"));
    }
    setIsSending(false);
  };

  const handleDelete = async (comment: InspirationComment) => {
    setDeletingId(comment.id);
    try {
      await deleteComment(inspirationId, comment.id);
      const next = comments.filter((c) => c.id !== comment.id);
      setComments(next);
      onCountChange(inspirationId, next.length);
    } catch (err) {
      notifyError(err, t("moodboard.viewer.commentDeleteFailed"));
    }
    setDeletingId(null);
  };

  const renderList = () => {
    if (isLoading) {
      return (
        <div className="inspirationComments__state">
          <Spin />
        </div>
      );
    }
    if (hasError) {
      return (
        <div className="inspirationComments__state">
          <p>{t("moodboard.viewer.commentsFailed")}</p>
          <Button onClick={load}>{t("moodboard.viewer.retry")}</Button>
        </div>
      );
    }
    if (comments.length === 0) {
      return (
        <div className="inspirationComments__state">
          <span className="inspirationComments__stateIcon" aria-hidden="true">
            <MessageOutlined />
          </span>
          <p>{t("moodboard.viewer.noComment")}</p>
        </div>
      );
    }
    return (
      <ol
        className="inspirationComments__list"
        ref={listRef}
        data-testid="inspiration-comments"
      >
        {comments.map((comment, i) => {
          const userName = comment.author?.userName;
          const isOwn =
            me.id !== null && String(comment.authorId) === String(me.id);
          // Messages in a row from the same author are grouped
          const isFollowUp =
            i > 0 &&
            String(comments[i - 1].authorId) === String(comment.authorId);
          const when = comment.createdAt
            ? (formatRelativeTime(comment.createdAt, language) ??
              t("moodboard.viewer.justNow"))
            : null;
          return (
            <li
              key={comment.id}
              className={[
                "inspirationComments__comment",
                isOwn && "inspirationComments__comment--own",
                isFollowUp && "inspirationComments__comment--followUp",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {!isOwn && (
                <div className="inspirationComments__avatar">
                  {!isFollowUp && (
                    <FriendAvatar
                      friend={{
                        id: comment.authorId,
                        userName: userName ?? "?",
                        avatar: comment.author?.avatar,
                      }}
                      size={28}
                    />
                  )}
                </div>
              )}
              <div className="inspirationComments__content">
                {!isFollowUp && !isOwn && (
                  <div className="inspirationComments__meta">
                    {userName ? (
                      <Link
                        to={`/${encodeURIComponent(userName)}`}
                        className="inspirationComments__author"
                      >
                        {userName}
                      </Link>
                    ) : (
                      <span className="inspirationComments__author">?</span>
                    )}
                  </div>
                )}
                <div className="inspirationComments__bubbleRow">
                  <p className="inspirationComments__text">{comment.text}</p>
                  {/* The Moodboard page is the owner's: they may delete any comment */}
                  <Popconfirm
                    title={t("moodboard.viewer.deleteCommentConfirm")}
                    okText={t("moodboard.delete")}
                    cancelText={t("main.cancel")}
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleDelete(comment)}
                  >
                    <button
                      type="button"
                      className="inspirationComments__delete"
                      aria-label={t("moodboard.viewer.deleteComment")}
                      disabled={deletingId === comment.id}
                    >
                      <DeleteOutlined />
                    </button>
                  </Popconfirm>
                </div>
                {when && (
                  <span className="inspirationComments__time">{when}</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    );
  };

  return (
    <aside
      className="inspirationComments"
      aria-label={t("moodboard.viewer.comments")}
    >
      <header className="inspirationComments__header">
        <h2 className="inspirationComments__title">
          {t("moodboard.viewer.comments")}
          {!isLoading && !hasError && (
            <span className="inspirationComments__count">
              {comments.length}
            </span>
          )}
        </h2>
        <button
          type="button"
          className="inspirationViewer__iconButton"
          onClick={onClose}
          aria-label={t("moodboard.viewer.hideComments")}
        >
          <CloseOutlined />
        </button>
      </header>

      {renderList()}

      <form
        className="inspirationComments__form"
        onSubmit={(event) => {
          event.preventDefault();
          handleSend();
        }}
      >
        <Input.TextArea
          className="inspirationComments__input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends, Shift+Enter goes to the next line
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          }}
          placeholder={t("moodboard.viewer.addComment")}
          aria-label={t("moodboard.viewer.addComment")}
          autoSize={{ minRows: 1, maxRows: 5 }}
          maxLength={COMMENT_MAX_LENGTH}
          disabled={isLoading || hasError}
        />
        <Button
          type="primary"
          shape="circle"
          className="inspirationComments__send"
          htmlType="submit"
          icon={<SendOutlined />}
          aria-label={t("moodboard.viewer.send")}
          disabled={!draft.trim()}
          loading={isSending}
        />
      </form>
    </aside>
  );
};
