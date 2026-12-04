import React from "react";
import { BulbOutlined, LinkOutlined, UserOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { getInspiTags } from "../helpers/inspiTags";
import { getInspiLinkLabel, getSafeInspiLink } from "../helpers/inspiLink";
import { PlaceholderInspi } from "../placeholderInspis";

interface InspiCardProps {
  inspi: PlaceholderInspi;
  language: Language;
}

export const InspiCard: React.FC<InspiCardProps> = ({ inspi, language }) => {
  const { t } = useTranslation();
  const tags = getInspiTags(inspi, language);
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
              <Link key={tag.type} to={tag.to} className="inspi__tag">
                {tag.label}
              </Link>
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
        {inspi.source === "visitors" && (
          <div className="inspi__cardFooter">
            <UserOutlined />
            <span>{t("inspi.uploadedByVisitor")}</span>
          </div>
        )}
      </div>
    </div>
  );
};
