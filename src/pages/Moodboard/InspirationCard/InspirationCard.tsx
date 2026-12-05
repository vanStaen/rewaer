import React from "react";
import { Popconfirm, Spin, Tooltip } from "antd";
import {
  BulbOutlined,
  DeleteOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  LinkOutlined,
  MessageOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Inspiration, MOODBOARD_BUCKET } from "@type/inspirationTypes";
import { isPrivateInspiration } from "../helpers/isPrivateInspiration";
import { getInspirationTags } from "../helpers/inspirationTags";
import {
  getInspirationLinkLabel,
  getSafeInspirationLink,
} from "../helpers/inspirationLink";

interface InspirationCardProps {
  inspiration: Inspiration;
  language: Language;
  /** Make the inspiration private or public (own inspirations only) */
  onTogglePrivate?: (inspiration: Inspiration) => void;
  onDelete?: (inspiration: Inspiration) => void;
  /** An update or deletion of this inspiration is running */
  isBusy?: boolean;
  /** Open the inspiration in the full screen viewer */
  onOpen?: (inspiration: Inspiration) => void;
}

export const InspirationCard: React.FC<InspirationCardProps> = ({
  inspiration,
  language,
  onTogglePrivate,
  onDelete,
  isBusy = false,
  onOpen,
}) => {
  const { t } = useTranslation();
  const [mediaUrl, isLoading, error] = useMediaUrl(
    inspiration.mediaId,
    MOODBOARD_BUCKET,
    "m",
  );
  const tags = getInspirationTags(inspiration, language);
  const link = getSafeInspirationLink(inspiration.link);
  const text = inspiration.text?.trim();
  const isPrivate = isPrivateInspiration(inspiration);
  const isMine = inspiration.source === "mine";
  const uploaderName = inspiration.uploader?.userName;

  return (
    <div className="moodboard__card" data-testid="inspiration-card">
      <div
        className={`moodboard__picture${
          mediaUrl ? "" : " moodboard__picture--empty"
        }`}
      >
        {mediaUrl && onOpen ? (
          <button
            type="button"
            className="moodboard__open"
            onClick={() => onOpen(inspiration)}
            aria-label={t("moodboard.viewer.open")}
          >
            <img
              src={mediaUrl}
              alt={text || t("addInspiration.pictureAlt")}
              className="moodboard__image"
              loading="lazy"
            />
          </button>
        ) : mediaUrl ? (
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
        )}
        {isPrivate && (
          <Tooltip title={t("main.isPrivate")}>
            <span
              className="moodboard__badge"
              data-testid="inspiration-private"
              aria-label={t("moodboard.private")}
            >
              <EyeInvisibleOutlined />
            </span>
          </Tooltip>
        )}
        {(onTogglePrivate || onDelete) && (
          <div className="moodboard__cardActions">
            {isMine && onTogglePrivate && (
              <Tooltip
                title={
                  isPrivate
                    ? t("moodboard.makePublic")
                    : t("moodboard.makePrivate")
                }
              >
                <button
                  type="button"
                  className="moodboard__cardAction"
                  onClick={() => onTogglePrivate(inspiration)}
                  disabled={isBusy}
                  aria-label={
                    isPrivate
                      ? t("moodboard.makePublic")
                      : t("moodboard.makePrivate")
                  }
                >
                  {isPrivate ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                </button>
              </Tooltip>
            )}
            {onDelete && (
              <Popconfirm
                title={t("moodboard.deleteConfirm")}
                okText={t("moodboard.delete")}
                cancelText={t("main.cancel")}
                okButtonProps={{ danger: true }}
                onConfirm={() => onDelete(inspiration)}
              >
                <button
                  type="button"
                  className="moodboard__cardAction"
                  disabled={isBusy}
                  aria-label={t("moodboard.delete")}
                >
                  <DeleteOutlined />
                </button>
              </Popconfirm>
            )}
          </div>
        )}
      </div>
      <div className="moodboard__cardBody">
        {tags.length > 0 && (
          <div className="moodboard__tags">
            {tags.map((tag) => (
              <Link key={tag.type} to={tag.to} className="moodboard__tag">
                {tag.label}
              </Link>
            ))}
          </div>
        )}
        {text && <p className="moodboard__text">{text}</p>}
        {onOpen && (inspiration.commentCount ?? 0) > 0 && (
          <button
            type="button"
            className="moodboard__comments"
            onClick={() => onOpen(inspiration)}
            data-testid="inspiration-comment-count"
          >
            <MessageOutlined />
            <span>{inspiration.commentCount}</span>
          </button>
        )}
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
        {inspiration.source === "visitors" && (
          <div className="moodboard__cardFooter">
            <UserOutlined />
            {uploaderName ? (
              <span>
                {t("moodboard.sentBy")}{" "}
                <Link to={`/${uploaderName}`} className="moodboard__uploader">
                  {uploaderName}
                </Link>
              </span>
            ) : (
              <span>{t("moodboard.uploadedByVisitor")}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
