import React from "react";
import { useTranslation } from "react-i18next";

import { UploadModal } from "@components/UploadModal/UploadModal";
import { WardrobePage } from "./wardrobeTypes";

import "./Wardrobe.less";

export interface WardrobeHeaderProps {
  page: WardrobePage;
  total: number;
}

export const WardrobeHeader: React.FC<WardrobeHeaderProps> = ({
  page,
  total,
}) => {
  const { t } = useTranslation();

  return (
    <div className="wardrobe__header">
      <div className="wardrobe__heading">
        <div className="wardrobe__titleRow">
          <h1 className="wardrobe__title">{t(`${page}.pageTitle`)}</h1>
          <span className="wardrobe__count" data-testid="wardrobe-count">
            {t(`${page}.count`, { count: total })}
          </span>
        </div>
        <p className="wardrobe__tagline">{t(`${page}.tagline`)}</p>
      </div>
      <UploadModal
        page={page}
        trigger="button"
        triggerLabel={t(`${page}.createButton`)}
      />
    </div>
  );
};
