import React, { useEffect, useState } from "react";
import { Spin } from "antd";
import {
  BulbOutlined,
  CalendarOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { formatLookDate } from "@pages/Looks/LookDetail/helpers/lookLabels";
import { Inspiration, MOODBOARD_BUCKET } from "@type/inspirationTypes";
import { isPrivateInspiration } from "../helpers/isPrivateInspiration";
import { getInspirationTags } from "../helpers/inspirationTags";
import {
  getInspirationLinkLabel,
  getSafeInspirationLink,
} from "../helpers/inspirationLink";

interface InspirationSlideProps {
  inspiration: Inspiration;
  language: Language;
  /** Close to the shown slide: its picture is loaded */
  isNear: boolean;
  /** The logged-in user, to show "You" as the uploader of their own */
  me: {
    id: number | string | null;
    userName: string | null;
    avatar?: string | null;
  };
}

/**
 * One inspiration of the viewer: the big picture, and its data below it
 * (who added it and when, its note, tags and link).
 */
export const InspirationSlide: React.FC<InspirationSlideProps> = ({
  inspiration,
  language,
  isNear,
  me,
}) => {
  const { t } = useTranslation();
  // Once near, the picture stays loaded
  const [shouldLoad, setShouldLoad] = useState(isNear);
  useEffect(() => {
    if (isNear) setShouldLoad(true);
  }, [isNear]);
  const [mediaUrl, isLoading] = useMediaUrl(
    shouldLoad ? inspiration.mediaId : null,
    MOODBOARD_BUCKET,
    "b",
  );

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
    <article
      className="inspirationViewer__card"
      data-testid="inspiration-slide"
    >
      <div className="inspirationViewer__media">
        {mediaUrl ? (
          <img
            src={mediaUrl}
            alt={text || t("addInspiration.pictureAlt")}
            className="inspirationViewer__image"
          />
        ) : isLoading || !shouldLoad ? (
          <Spin />
        ) : (
          <BulbOutlined className="inspirationViewer__mediaIcon" />
        )}
      </div>

      <div className="inspirationViewer__info">
        <div className="inspirationViewer__byline">
          {uploader && (
            <FriendAvatar
              friend={{
                id: uploader.id ?? "",
                userName: uploader.userName || "?",
                avatar: uploader.avatar,
              }}
              size={28}
            />
          )}
          {isMine ? (
            <span className="inspirationViewer__uploader">
              {t("moodboard.viewer.you")}
            </span>
          ) : uploader?.userName ? (
            <span>
              {t("moodboard.sentBy")}{" "}
              <Link
                to={`/${encodeURIComponent(uploader.userName)}`}
                className="inspirationViewer__uploader"
              >
                {uploader.userName}
              </Link>
            </span>
          ) : (
            <span>{t("moodboard.uploadedByVisitor")}</span>
          )}
        </div>

        {text && <p className="inspirationViewer__text">{text}</p>}

        {tags.length > 0 && (
          <div className="inspirationViewer__tags">
            {tags.map((tag) => (
              <Link
                key={tag.type}
                to={tag.to}
                className="inspirationViewer__tag"
              >
                {tag.label}
              </Link>
            ))}
          </div>
        )}

        <ul className="inspirationViewer__data">
          {link && (
            <li>
              <a
                className="inspirationViewer__link"
                href={link.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                title={link.href}
              >
                <LinkOutlined />
                <span>{getInspirationLinkLabel(link)}</span>
              </a>
            </li>
          )}
          {date && (
            <li>
              <CalendarOutlined />
              <span>{t("moodboard.viewer.addedOn", { date })}</span>
            </li>
          )}
          <li>
            {isPrivate ? <EyeInvisibleOutlined /> : <EyeOutlined />}
            <span>
              {isPrivate
                ? t("moodboard.private")
                : t("moodboard.viewer.public")}
            </span>
          </li>
        </ul>
      </div>
    </article>
  );
};
