import React from "react";
import { BulbOutlined, LinkOutlined, UserOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  getLookCategoryLabel,
  getSeasonLabel,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { getInspiLinkLabel, getSafeInspiLink } from "../helpers/inspiLink";
import { PlaceholderInspi } from "../placeholderInspis";

interface InspiCardProps {
  inspi: PlaceholderInspi;
  language: Language;
}

export const InspiCard: React.FC<InspiCardProps> = ({ inspi, language }) => {
  const { t } = useTranslation();
  const tags = [
    getLookCategoryLabel(inspi.category, language),
    getSeasonLabel(inspi.season, language),
  ].filter((tag): tag is string => Boolean(tag));
  const link = getSafeInspiLink(inspi.link);
  const text = inspi.text?.trim();

  return (
    <div className="inspi__card" data-testid="inspi-card">
      <div
        className="inspi__picture"
        style={{ aspectRatio: `1 / ${inspi.ratio}` }}
      >
        <BulbOutlined className="inspi__pictureIcon" />
      </div>
      <div className="inspi__cardBody">
        {tags.length > 0 && (
          <div className="inspi__tags">
            {tags.map((tag) => (
              <span key={tag} className="inspi__tag">
                {tag}
              </span>
            ))}
          </div>
        )}
        {text && <p className="inspi__text">{text}</p>}
        {link && (
          <a
            className="inspi__link"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            title={link.href}
          >
            <LinkOutlined />
            <span>{getInspiLinkLabel(link)}</span>
          </a>
        )}
        <div className="inspi__cardFooter">
          <UserOutlined />
          <span>
            {inspi.source === "mine"
              ? t("inspi.uploadedByYou")
              : t("inspi.uploadedByVisitor")}
          </span>
        </div>
      </div>
    </div>
  );
};
