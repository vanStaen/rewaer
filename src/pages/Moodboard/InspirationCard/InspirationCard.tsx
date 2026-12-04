import React from "react";
import { Tooltip } from "antd";
import {
  BulbOutlined,
  EyeInvisibleOutlined,
  LinkOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { isPrivateInspiration } from "../helpers/isPrivateInspiration";
import { getInspirationTags } from "../helpers/inspirationTags";
import {
  getInspirationLinkLabel,
  getSafeInspirationLink,
} from "../helpers/inspirationLink";
import { PlaceholderInspiration } from "../placeholderInspirations";

interface InspirationCardProps {
  inspiration: PlaceholderInspiration;
  language: Language;
}

export const InspirationCard: React.FC<InspirationCardProps> = ({
  inspiration,
  language,
}) => {
  const { t } = useTranslation();
  const tags = getInspirationTags(inspiration, language);
  const link = getSafeInspirationLink(inspiration.link);
  const text = inspiration.text?.trim();

  return (
    <div className="moodboard__card" data-testid="inspiration-card">
      <div
        className="moodboard__picture"
        style={{ aspectRatio: `1 / ${inspiration.ratio}` }}
      >
        <BulbOutlined className="moodboard__pictureIcon" />
        {isPrivateInspiration(inspiration) && (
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
            <span>{t("moodboard.uploadedByVisitor")}</span>
          </div>
        )}
      </div>
    </div>
  );
};
