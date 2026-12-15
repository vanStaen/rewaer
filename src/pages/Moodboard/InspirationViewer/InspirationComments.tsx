import React, { useCallback, useEffect, useRef, useState } from "react";
import { Button, Dropdown, Modal, Spin } from "antd";
import type { MenuProps } from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EllipsisOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  FlagOutlined,
  LinkOutlined,
  SkinOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Confirm } from "@components/Confirm/Confirm";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { formatLookDate } from "@pages/Looks/LookDetail/helpers/lookLabels";
import { notifyError } from "@helpers/notifyError";
import { useReportContent } from "@hooks/useReportContent";
import { confirmDialog } from "@helpers/confirmAction";
import {
  getProfileElementPath,
  getUserMoodboardPath,
  getProfilePath,
} from "@helpers/routes";
import {
  COMMENT_MAX_LENGTH,
  Inspiration,
  InspirationComment,
} from "@type/inspirationTypes";
import { addComment, deleteComment, fetchComments } from "../moodboardApi";
import { formatRelativeTime } from "../helpers/relativeTime";
import { LinkedElementsList } from "../LinkedElements/LinkedElementsList";
import {
  getInspirationLinkLabel,
  getSafeInspirationLink,
} from "../helpers/inspirationLink";

export interface ViewerUser {
  id: number | string | null;
  userName: string | null;
  avatar?: string | null;
}

interface InspirationCommentsProps {
  inspiration: Inspiration;
  language: Language;
  /**
   * The logged-in user, author of the new comments. They may delete their
   * own comments, and any comment of their own moodboard.
   */
  me: ViewerUser;
  /** The number of comments changed (loaded, added or deleted) */
  onCountChange: (inspirationId: Inspiration["id"], count: number) => void;
  /** Make the inspiration private or public */
  onTogglePrivate?: (inspiration: Inspiration) => void;
  onDelete?: (inspiration: Inspiration) => void;
  /** An update or deletion of the inspiration is running */
  isBusy?: boolean;
  /** Show the tools to edit the picture (own moodboard only) */
  onEditPicture?: () => void;
  /** Change the items and looks it is linked to */
  onEditLinks?: (inspiration: Inspiration) => void;
}

const UserName: React.FC<{ userName?: string | null; className: string }> = ({
  userName,
  className,
}) =>
  userName ? (
    <Link to={getProfilePath(userName)} className={className}>
      {userName}
    </Link>
  ) : (
    <span className={className}>?</span>
  );

/**
 * The side of the inspiration viewer: who added the inspiration, its note
 * and comments, the items and looks it is linked to, its link and data, and the field to comment it.
 */
export const InspirationComments: React.FC<InspirationCommentsProps> = ({
  inspiration,
  language,
  me,
  onCountChange,
  onTogglePrivate,
  onDelete,
  isBusy = false,
  onEditPicture,
  onEditLinks,
}) => {
  const { t } = useTranslation();
  const [modal, modalContext] = Modal.useModal();
  const { openReport, reportModal } = useReportContent();
  const [comments, setComments] = useState<InspirationComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [deletingId, setDeletingId] = useState<InspirationComment["id"] | null>(
    null,
  );
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inspirationId = inspiration.id;
  // Ignore the answers for an inspiration that is no longer shown
  const currentId = useRef(inspirationId);
  currentId.current = inspirationId;

  const isSentByVisitor = inspiration.source === "visitors";
  // The owner of the moodboard may delete any comment, the others their own
  const isOwner =
    me.id !== null &&
    inspiration.userId !== undefined &&
    String(inspiration.userId) === String(me.id);
  const canDeleteComment = (comment: InspirationComment) =>
    isOwner || (me.id !== null && String(comment.authorId) === String(me.id));
  const uploader: ViewerUser = {
    id: inspiration.uploader.id,
    userName: inspiration.uploader.userName,
    avatar: inspiration.uploader.avatar,
  };
  // Logged-in users can report what others wrote or posted
  const isSomeoneElse = (authorId: ViewerUser["id"] | undefined) =>
    me.id !== null &&
    authorId !== null &&
    authorId !== undefined &&
    String(authorId) !== String(me.id);
  const canReportInspiration = isSomeoneElse(uploader.id);
  const repostSourceName = inspiration.repostOf?.user?.userName;
  const savedFromLook = inspiration.savedFromLook;
  const lookOwnerName = savedFromLook?.user?.userName;
  const isPrivate = inspiration.private;
  const text = inspiration.text?.trim();
  const link = getSafeInspirationLink(inspiration.link);
  const date = formatLookDate(inspiration.createdAt, language);
  const commentCount = isLoading
    ? (inspiration.commentCount ?? 0)
    : comments.length;

  const timeAgo = (timestamp?: number) =>
    timestamp
      ? (formatRelativeTime(timestamp, language) ??
        t("moodboard.viewer.justNow"))
      : null;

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
    const value = draft.trim();
    if (!value || isSending) return;
    setIsSending(true);
    try {
      const comment = await addComment(inspirationId, value);
      if (currentId.current === inspirationId) {
        const next = [...comments, comment];
        setComments(next);
        setDraft("");
        if (inputRef.current) inputRef.current.style.height = "";
        onCountChange(inspirationId, next.length);
        requestAnimationFrame(scrollToEnd);
      }
    } catch (err) {
      notifyError(err, t("moodboard.viewer.commentFailed"));
    }
    setIsSending(false);
  };

  const handleDeleteComment = async (comment: InspirationComment) => {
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

  const menuItems: MenuProps["items"] = [
    ...(onEditPicture
      ? [
          {
            key: "edit",
            icon: <EditOutlined />,
            label: t("moodboard.viewer.editPicture"),
            onClick: onEditPicture,
          },
        ]
      : []),
    ...(onEditLinks
      ? [
          {
            key: "links",
            icon: <SkinOutlined />,
            label: t("inspirationLinks.edit"),
            onClick: () => onEditLinks(inspiration),
          },
        ]
      : []),
    ...(onTogglePrivate
      ? [
          {
            key: "private",
            icon: isPrivate ? <EyeOutlined /> : <EyeInvisibleOutlined />,
            label: isPrivate
              ? t("moodboard.makePublic")
              : t("moodboard.makePrivate"),
            onClick: () => onTogglePrivate(inspiration),
          },
        ]
      : []),
    ...(canReportInspiration
      ? [
          {
            key: "report",
            icon: <FlagOutlined />,
            label: t("report.reportContent"),
            onClick: () =>
              openReport({
                userId: uploader.id as number | string,
                userName: uploader.userName ?? "",
                element: { type: "inspiration", id: inspiration.id },
              }),
          },
        ]
      : []),
    ...(onDelete
      ? [
          {
            key: "delete",
            icon: <DeleteOutlined />,
            danger: true,
            label: t("moodboard.delete"),
            onClick: () =>
              confirmDialog(modal.confirm, {
                icon: <DeleteOutlined />,
                title: t("moodboard.deleteConfirm"),
                content: t("moodboard.deleteConfirmText"),
                okText: t("moodboard.delete"),
                cancelText: t("main.cancel"),
                onOk: () => onDelete(inspiration),
              }),
          },
        ]
      : []),
  ];

  const renderComments = () => {
    if (isLoading) {
      return (
        <div className="inspirationPanel__state">
          <Spin size="small" />
        </div>
      );
    }
    if (hasError) {
      return (
        <div className="inspirationPanel__state">
          <p>{t("moodboard.viewer.commentsFailed")}</p>
          <Button size="small" onClick={load}>
            {t("moodboard.viewer.retry")}
          </Button>
        </div>
      );
    }
    if (comments.length === 0) {
      // With a note there already is a first comment
      if (text) return null;
      return (
        <div className="inspirationPanel__state">
          <p className="inspirationPanel__stateTitle">
            {t("moodboard.viewer.noCommentTitle")}
          </p>
          <p>{t("moodboard.viewer.noComment")}</p>
        </div>
      );
    }
    return (
      <ol
        className="inspirationPanel__comments"
        data-testid="inspiration-comments"
      >
        {comments.map((comment) => (
          <li key={comment.id} className="inspirationPanel__entry">
            <FriendAvatar
              friend={{
                id: comment.authorId,
                userName: comment.author?.userName ?? "?",
                avatar: comment.author?.avatar,
              }}
              size={32}
            />
            <div className="inspirationPanel__entryBody">
              <p className="inspirationPanel__entryText">
                <UserName
                  userName={comment.author?.userName}
                  className="inspirationPanel__name"
                />{" "}
                {comment.text}
              </p>
              <div className="inspirationPanel__entryMeta">
                {comment.createdAt && <span>{timeAgo(comment.createdAt)}</span>}
                {canDeleteComment(comment) && (
                  <Confirm
                    title={t("moodboard.viewer.deleteCommentConfirm")}
                    description={t("moodboard.viewer.deleteCommentConfirmText")}
                    icon={<DeleteOutlined />}
                    okText={t("moodboard.delete")}
                    cancelText={t("main.cancel")}
                    onConfirm={() => handleDeleteComment(comment)}
                  >
                    <button
                      type="button"
                      className="inspirationPanel__metaButton"
                      disabled={deletingId === comment.id}
                    >
                      {t("moodboard.viewer.deleteComment")}
                    </button>
                  </Confirm>
                )}
                {isSomeoneElse(comment.authorId) && (
                  <button
                    type="button"
                    className="inspirationPanel__metaButton"
                    onClick={() =>
                      openReport({
                        userId: comment.authorId,
                        userName: comment.author?.userName ?? "",
                        element: { type: "comment", id: comment.id },
                      })
                    }
                  >
                    {t("report.reportContent")}
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    );
  };

  return (
    <aside
      className="inspirationPanel"
      aria-label={t("moodboard.viewer.comments")}
    >
      {modalContext}
      {reportModal}

      <div className="inspirationPanel__scroll" ref={listRef}>
        {text && (
          <div className="inspirationPanel__entry inspirationPanel__entry--caption">
            <FriendAvatar
              friend={{
                id: uploader.id ?? "",
                userName: uploader.userName || "?",
                avatar: uploader.avatar,
              }}
              size={32}
            />
            <div className="inspirationPanel__entryBody">
              <p className="inspirationPanel__entryText">
                <UserName
                  userName={uploader.userName}
                  className="inspirationPanel__name"
                />{" "}
                {text}
              </p>
              {inspiration.createdAt && (
                <div className="inspirationPanel__entryMeta">
                  <span>{timeAgo(inspiration.createdAt)}</span>
                </div>
              )}
            </div>
          </div>
        )}
        {renderComments()}
      </div>

      {/* Only when the inspiration is linked to items or looks */}
      <LinkedElementsList inspiration={inspiration} />

      <section
        className="inspirationPanel__details"
        data-testid="inspiration-caption"
      >
        <div className="inspirationPanel__actions">
          <p className="inspirationPanel__count">
            <span data-testid="inspiration-viewer-comment-count">
              {commentCount}
            </span>{" "}
            {t("moodboard.viewer.commentsCount", { count: commentCount })}
          </p>
          <span
            className="inspirationPanel__visibility"
            title={isPrivate ? t("main.isPrivate") : undefined}
          >
            {isPrivate ? <EyeInvisibleOutlined /> : <EyeOutlined />}
            {isPrivate ? t("moodboard.private") : t("moodboard.viewer.public")}
          </span>
          {menuItems.length > 0 && (
            <Dropdown
              menu={{ items: menuItems }}
              trigger={["click"]}
              placement="topRight"
              disabled={isBusy}
            >
              <button
                type="button"
                className="inspirationPanel__iconButton inspirationPanel__iconButton--large"
                aria-label={t("moodboard.viewer.moreActions")}
              >
                <EllipsisOutlined />
              </button>
            </Dropdown>
          )}
        </div>

        {link && (
          <a
            className="inspirationPanel__link"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            title={link.href}
          >
            <LinkOutlined />
            <span>{getInspirationLinkLabel(link)}</span>
          </a>
        )}

        {savedFromLook && lookOwnerName && (
          <p
            className="inspirationPanel__sender"
            data-testid="inspiration-viewer-saved-from-look"
          >
            {t("moodboard.savedFromLookOf")}{" "}
            <Link
              to={getProfileElementPath(
                lookOwnerName,
                "look",
                savedFromLook.id,
              )}
              className="inspirationPanel__name"
            >
              {lookOwnerName}
            </Link>
          </p>
        )}

        {repostSourceName && (
          <p
            className="inspirationPanel__sender"
            data-testid="inspiration-viewer-repost-of"
          >
            {t("moodboard.repostedFrom")}{" "}
            <Link
              to={getUserMoodboardPath(repostSourceName)}
              className="inspirationPanel__name"
            >
              {repostSourceName}
            </Link>
          </p>
        )}

        {isSentByVisitor && (
          <p className="inspirationPanel__sender">
            {t("moodboard.sentBy")}{" "}
            <UserName
              userName={uploader.userName}
              className="inspirationPanel__name"
            />
          </p>
        )}

        {date && (
          <time className="inspirationPanel__date">
            {t("moodboard.viewer.addedOn", { date })}
          </time>
        )}
      </section>

      <form
        className="inspirationPanel__form"
        onSubmit={(event) => {
          event.preventDefault();
          handleSend();
        }}
      >
        <textarea
          ref={inputRef}
          className="inspirationPanel__input"
          value={draft}
          rows={1}
          onChange={(event) => {
            setDraft(event.target.value);
            // Grows with the text, up to a few lines (see the max-height)
            event.target.style.height = "auto";
            event.target.style.height = `${event.target.scrollHeight}px`;
          }}
          onKeyDown={(event) => {
            // Enter posts, Shift+Enter goes to the next line
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          }}
          placeholder={t("moodboard.viewer.addComment")}
          aria-label={t("moodboard.viewer.addComment")}
          maxLength={COMMENT_MAX_LENGTH}
          disabled={isLoading || hasError}
        />
        <button
          type="submit"
          className="inspirationPanel__post"
          disabled={!draft.trim() || isSending}
        >
          {t("moodboard.viewer.post")}
        </button>
      </form>
    </aside>
  );
};
