import React from "react";
import { useTranslation } from "react-i18next";

import { UploadModal } from "@components/UploadModal/UploadModal";

export interface ItemsHeaderProps {
  total: number;
}

export const ItemsHeader: React.FC<ItemsHeaderProps> = ({ total }) => {
  const { t } = useTranslation();

  return (
    <div className="items__header">
      <div className="items__heading">
        <div className="items__titleRow">
          <h1 className="items__title">{t("items.yourItems")}</h1>
          <span className="items__count" data-testid="items-count">
            {t("items.itemsCount", { count: total })}
          </span>
        </div>
        <p className="items__tagline">{t("items.tagline")}</p>
      </div>
      <UploadModal
        page="items"
        trigger="button"
        triggerLabel={t("items.addAnItem")}
      />
    </div>
  );
};
