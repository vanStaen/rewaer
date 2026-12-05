import React from "react";
import {
  EyeInvisibleOutlined,
  EyeOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { formatLookDate } from "@pages/Looks/LookDetail/helpers/lookLabels";
import { Inspiration } from "@type/inspirationTypes";
import { isPrivateInspiration } from "../helpers/isPrivateInspiration";
import { getInspirationTags } from "../helpers/inspirationTags";
import {
  getInspirationLinkLabel,
  getSafeInspirationLink,
} from "../helpers/inspirationLink";

interface InspirationCaptionProps {
  inspiration: Inspiration;
  language: Language;
  /** The logged-in user, shown as the uploader of their own inspirations */
  me: {
    id: number | string | null;
    userName: string | null;
    avatar?: string | null;
  };
}

/**
 * The caption of the shown inspiration, below the picture: its note, its
 * tags, and a sheet of its data (who added it, when, link, visibility).
 */
export const InspirationCaption: React.FC<InspirationCaptionProps> = ({
  inspiration,
  language,
  me,
}) => {
  const { t } = useTranslation();
  const tags = getInspirationTags(inspiration, language);
  const link = getSafeInspirationLink(inspiration.link);
  const text = inspiration.text?.trim();
  const isPrivate = isPrivateInspiration(inspiration);
  const isMine = inspiration.source === "mine";
  const uploader = isMine
    ? { id: me.id ?? "me", userName: me.userName ?? "", avatar: me.avatar }
    : inspiration.uploader;
  const date = formatLookDate(inspiration.createdAt, language);

  return (
    <section
      className="inspirationCaption"
      data-testid="inspiration-caption"
      aria-live="polite"
    >
      <div className="inspirationCaption__main">
        {text && <p className="inspirationCaption__text">{text}</p>}
        {tags.length > 0 && (
          <div className="inspirationCaption__tags">
            {tags.map((tag) => (
              <Link
                key={tag.type}
                to={tag.to}
                className="inspirationCaption__tag"
              >
                {tag.label}
              </Link>
            ))}
          </div>
        )}
      </div>

      <dl className="inspirationCaption__data">
        <div className="inspirationCaption__field">
          <dt>{t("moodboard.viewer.addedBy")}</dt>
          <dd className="inspirationCaption__by">
            {uploader && (
              <FriendAvatar
                friend={{
                  id: uploader.id ?? "",
                  userName: uploader.userName || "?",
                  avatar: uploader.avatar,
                }}
                size={20}
              />
            )}
            {isMine ? (
              <span>{t("moodboard.viewer.you")}</span>
            ) : uploader?.userName ? (
              <Link
                to={`/${encodeURIComponent(uploader.userName)}`}
                className="inspirationCaption__link"
              >
                {uploader.userName}
              </Link>
            ) : (
              <span>{t("moodboard.uploadedByVisitor")}</span>
            )}
          </dd>
        </div>
        {date && (
          <div className="inspirationCaption__field">
            <dt>{t("moodboard.viewer.added")}</dt>
            <dd>{date}</dd>
          </div>
        )}
        <div className="inspirationCaption__field">
          <dt>{t("moodboard.visibility")}</dt>
          <dd>
            {isPrivate ? <EyeInvisibleOutlined /> : <EyeOutlined />}
            <span>
              {isPrivate
                ? t("moodboard.private")
                : t("moodboard.viewer.public")}
            </span>
          </dd>
        </div>
        {link && (
          <div className="inspirationCaption__field">
            <dt>{t("addInspiration.link")}</dt>
            <dd>
              <a
                className="inspirationCaption__link"
                href={link.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                title={link.href}
              >
                <LinkOutlined />
                <span>{getInspirationLinkLabel(link)}</span>
              </a>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
};
