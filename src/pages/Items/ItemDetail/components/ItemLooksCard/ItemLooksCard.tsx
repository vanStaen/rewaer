import React from "react";
import { Spin } from "antd";
import { SkinOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Look } from "@type/lookTypes";
import { getLookPath } from "@helpers/routes";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";
import { DetailCard } from "../DetailCard/DetailCard";

import "./ItemLooksCard.less";

interface LookThumbProps {
  look: Look;
}

/** Look photo, or the patchwork of its item pictures when it has none */
const LookThumb: React.FC<LookThumbProps> = ({ look }) => {
  const [mediaUrl, isLoading, error] = useMediaUrl(look.mediaId, "looks", "t");
  const itemMediaIds = (look.itemMediaIds ?? []).filter(Boolean);

  return (
    <div className="itemLooksCard__thumb">
      {!look.mediaId && itemMediaIds.length > 0 ? (
        <LookPatchwork mediaIds={itemMediaIds} size="t" alt={look.title} />
      ) : isLoading && look.mediaId ? (
        <Spin size="small" />
      ) : mediaUrl && !error ? (
        <img src={mediaUrl} alt={look.title} loading="lazy" />
      ) : (
        <SkinOutlined className="itemLooksCard__thumbFallback" />
      )}
    </div>
  );
};

interface ItemLooksCardProps {
  looks: Look[];
  isLoading: boolean;
  getLookSubtitle: (look: Look) => string;
}

/** Lists the looks of the user that include the item */
export const ItemLooksCard: React.FC<ItemLooksCardProps> = ({
  looks,
  isLoading,
  getLookSubtitle,
}) => {
  const { t } = useTranslation();

  return (
    <DetailCard
      className="itemLooksCard"
      title={t("itemDetail.inLooks")}
      description={
        isLoading
          ? null
          : looks.length === 0
            ? t("itemDetail.noLooks")
            : t("itemDetail.looksCount", { count: looks.length })
      }
    >
      {isLoading && (
        <div className="itemLooksCard__loading">
          <Spin />
        </div>
      )}
      {!isLoading && looks.length > 0 && (
        <ul className="itemLooksCard__list">
          {looks.map((look) => {
            const subtitle = getLookSubtitle(look);
            return (
              <li key={look.id} className="itemLooksCard__row">
                <Link to={getLookPath(look.id)} className="itemLooksCard__link">
                  <LookThumb look={look} />
                  <div className="itemLooksCard__info">
                    <span className="itemLooksCard__title">{look.title}</span>
                    {subtitle && (
                      <span className="itemLooksCard__meta">{subtitle}</span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DetailCard>
  );
};
