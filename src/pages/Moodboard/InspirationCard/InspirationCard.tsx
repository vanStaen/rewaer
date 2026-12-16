import React from "react";
import { Dropdown, Modal, Spin, Tooltip } from "antd";
import type { MenuProps } from "antd";
import {
  BulbOutlined,
  CameraOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  LinkOutlined,
  MessageOutlined,
  RetweetOutlined,
  SkinOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { confirmDialog } from "@helpers/confirmAction";

import { TapTooltip } from "@components/TapTooltip/TapTooltip";
import { useMediaUrl } from "@hooks/useMediaUrl";
import {
  getProfileElementPath,
  getUserMoodboardPath,
  getProfilePath,
} from "@helpers/routes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { formatLookDate } from "@pages/Looks/LookDetail/helpers/lookLabels";
import { Inspiration, MOODBOARD_BUCKET } from "@type/inspirationTypes";
import {
  getInspirationLinkLabel,
  getSafeInspirationLink,
} from "../helpers/inspirationLink";

interface InspirationCardProps {
  inspiration: Inspiration;
  /** Make the inspiration private or public */
  onTogglePrivate?: (inspiration: Inspiration) => void;
  onDelete?: (inspiration: Inspiration) => void;
  /** An update or deletion of this inspiration is running */
  isBusy?: boolean;
  /** Open the inspiration in the full screen viewer */
  onOpen?: (inspiration: Inspiration) => void;
  /** On another user's moodboard: repost it on one's own moodboard */
  onRepost?: (inspiration: Inspiration) => void;
  /** Language the creation date is written in */
  language?: Language;
  /** The logged-in user: their own looks, saved by others, can't be reposted */
  viewerId?: number | string | null;
}

export const InspirationCard: React.FC<InspirationCardProps> = ({
  inspiration,
  onTogglePrivate,
  onDelete,
  isBusy = false,
  onOpen,
  onRepost,
  language = "en",
  viewerId,
}) => {
  const { t } = useTranslation();
  const [mediaUrl, isLoading, error] = useMediaUrl(
    inspiration.mediaId,
    MOODBOARD_BUCKET,
    "m",
  );
  const link = getSafeInspirationLink(inspiration.link);
  const text = inspiration.text?.trim();
  const isPrivate = inspiration.private;
  const uploaderName = inspiration.uploader.userName;
  const repostSourceName = inspiration.repostOf?.user?.userName;
  const commentCount = inspiration.commentCount ?? 0;
  const itemCount = inspiration.linkedItems?.length ?? 0;
  const lookCount = inspiration.linkedLooks?.length ?? 0;
  const isReposted = Boolean(inspiration.reposted);
  const createdOn = formatLookDate(inspiration.createdAt, language);
  const isMyLook =
    viewerId !== null &&
    viewerId !== undefined &&
    inspiration.savedFromLook?.user?.id !== undefined &&
    String(inspiration.savedFromLook.user.id) === String(viewerId);
  // A private inspiration (shown to friends) can't be reposted, nor one's
  // own look
  const canRepost = Boolean(onRepost) && !isPrivate && !isMyLook;
  const hasStats =
    commentCount > 0 || itemCount > 0 || lookCount > 0 || canRepost;
  const isSentByVisitor = inspiration.source === "visitors";
  const isRepost = Boolean(inspiration.repostOf);
  const savedFromLook = inspiration.savedFromLook;
  const lookOwnerName = savedFromLook?.user?.userName;

  const [modal, contextHolder] = Modal.useModal();

  // The owner's actions, grouped in one menu so the picture stays clear
  const menuItems: MenuProps["items"] = [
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

  const renderOrigin = () => {
    if (isSentByVisitor) {
      return (
        <span className="moodboard__origin">
          <UserOutlined />
          <span>
            {t("moodboard.sentBy")}{" "}
            <Link
              to={getProfilePath(uploaderName)}
              className="moodboard__uploader"
            >
              {uploaderName}
            </Link>
          </span>
        </span>
      );
    }
    // A look (saved, or reposted from another moodboard) credits its owner
    if (savedFromLook) {
      return (
        <span
          className="moodboard__origin"
          data-testid="inspiration-saved-from-look"
        >
          <CameraOutlined />
          {lookOwnerName ? (
            <span>
              {t("moodboard.savedFromLookOf")}{" "}
              <Link
                to={getProfileElementPath(
                  lookOwnerName,
                  "look",
                  savedFromLook.id,
                )}
                className="moodboard__uploader"
              >
                {lookOwnerName}
              </Link>
            </span>
          ) : (
            <span>{t("moodboard.savedFromLookUnknown")}</span>
          )}
        </span>
      );
    }
    if (isRepost) {
      return (
        <span className="moodboard__origin" data-testid="inspiration-repost-of">
          <RetweetOutlined />
          {repostSourceName ? (
            <span>
              {t("moodboard.repostedFrom")}{" "}
              <Link
                to={getUserMoodboardPath(repostSourceName)}
                className="moodboard__uploader"
              >
                {repostSourceName}
              </Link>
            </span>
          ) : (
            <span>{t("moodboard.repostedFromUnknown")}</span>
          )}
        </span>
      );
    }
    return null;
  };

  const picture = mediaUrl ? (
    <img
      src={mediaUrl}
      alt={text || t("addInspiration.pictureAlt")}
      className="moodboard__image"
      loading="lazy"
    />
  ) : isLoading ? (
    <Spin />
  ) : (
    <BulbOutlined
      className="moodboard__pictureIcon"
      aria-label={error ? t("main.errorLoadingImage") : undefined}
    />
  );

  return (
    <div className="moodboard__card" data-testid="inspiration-card">
      <div
        className={`moodboard__picture${
          mediaUrl ? "" : " moodboard__picture--empty"
        }`}
      >
        {onOpen ? (
          // The whole picture opens the viewer, even while it loads or
          // when it is broken
          <button
            type="button"
            className={`moodboard__open${
              mediaUrl ? "" : " moodboard__open--empty"
            }`}
            onClick={() => onOpen(inspiration)}
            aria-label={t("moodboard.viewer.open")}
          >
            {picture}
          </button>
        ) : (
          picture
        )}
        {isPrivate && (
          <TapTooltip title={t("main.isPrivate")}>
            <span
              className="moodboard__badge moodboard__badge--private"
              data-testid="inspiration-private"
              aria-label={t("moodboard.private")}
            >
              <EyeInvisibleOutlined />
            </span>
          </TapTooltip>
        )}
        {menuItems.length > 0 && (
          <Dropdown
            menu={{ items: menuItems }}
            trigger={["click"]}
            placement="bottomRight"
            disabled={isBusy}
          >
            <button
              type="button"
              className="moodboard__cardActions moodboard__cardAction"
              disabled={isBusy}
              aria-label={t("moodboard.viewer.moreActions")}
              data-testid="inspiration-card-menu"
            >
              <EllipsisOutlined />
            </button>
          </Dropdown>
        )}
        {contextHolder}
      </div>
      <div className="moodboard__cardBody">
        {text && <p className="moodboard__text">{text}</p>}
        {link && (
          <a
            className="moodboard__link"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            title={link.href}
          >
            <LinkOutlined />
            <span>{getInspirationLinkLabel(link)}</span>
          </a>
        )}
        <div className="moodboard__cardFooter">
          {renderOrigin()}
          <div className="moodboard__footerRow">
            {hasStats && (
              <div className="moodboard__stats">
                {commentCount > 0 &&
                  (onOpen ? (
                    <button
                      type="button"
                      className="moodboard__stat moodboard__comments"
                      onClick={() => onOpen(inspiration)}
                      aria-label={t("moodboard.commentsCount", {
                        count: commentCount,
                      })}
                      data-testid="inspiration-comment-count"
                    >
                      <MessageOutlined />
                      <span>{commentCount}</span>
                    </button>
                  ) : (
                    <Tooltip
                      title={t("moodboard.commentsCount", {
                        count: commentCount,
                      })}
                    >
                      <span
                        className="moodboard__stat"
                        data-testid="inspiration-comment-count"
                      >
                        <MessageOutlined />
                        <span>{commentCount}</span>
                      </span>
                    </Tooltip>
                  ))}
                {itemCount > 0 && (
                  <Tooltip
                    title={t("moodboard.linkedItemsCount", {
                      count: itemCount,
                    })}
                  >
                    <span
                      className="moodboard__stat"
                      data-testid="inspiration-item-count"
                      aria-label={t("moodboard.linkedItemsCount", {
                        count: itemCount,
                      })}
                    >
                      <SkinOutlined />
                      <span aria-hidden="true">{itemCount}</span>
                    </span>
                  </Tooltip>
                )}
                {lookCount > 0 && (
                  <Tooltip
                    title={t("moodboard.linkedLooksCount", {
                      count: lookCount,
                    })}
                  >
                    <span
                      className="moodboard__stat"
                      data-testid="inspiration-look-count"
                      aria-label={t("moodboard.linkedLooksCount", {
                        count: lookCount,
                      })}
                    >
                      <CameraOutlined />
                      <span aria-hidden="true">{lookCount}</span>
                    </span>
                  </Tooltip>
                )}
                {onRepost && canRepost && (
                  <Tooltip
                    title={
                      isReposted
                        ? t("moodboard.reposted")
                        : t("moodboard.repost")
                    }
                  >
                    <button
                      type="button"
                      className={`moodboard__stat moodboard__repost${
                        isReposted ? " moodboard__repost--done" : ""
                      }`}
                      onClick={() => onRepost(inspiration)}
                      disabled={isBusy || isReposted}
                      aria-label={
                        isReposted
                          ? t("moodboard.reposted")
                          : t("moodboard.repost")
                      }
                      aria-pressed={isReposted}
                      data-testid="inspiration-repost"
                    >
                      <RetweetOutlined />
                    </button>
                  </Tooltip>
                )}
              </div>
            )}
            {createdOn && inspiration.createdAt !== undefined && (
              <time
                className="moodboard__date"
                dateTime={new Date(inspiration.createdAt).toISOString()}
                data-testid="inspiration-date"
              >
                {createdOn}
              </time>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
