import React from "react";
import { useTranslation } from "react-i18next";

import { UploadModal } from "@components/UploadModal/UploadModal";

export interface LooksHeaderProps {
  total: number;
}

export const LooksHeader: React.FC<LooksHeaderProps> = ({ total }) => {
  const { t } = useTranslation();

  return (
    <div className="looks__header">
      <div className="looks__heading">
        <div className="looks__titleRow">
          <h1 className="looks__title">{t("looks.yourLooks")}</h1>
          <span className="looks__count" data-testid="looks-count">
            {t("looks.looksCount", { count: total })}
          </span>
        </div>
        <p className="looks__tagline">{t("looks.tagline")}</p>
      </div>
      <UploadModal
        page="looks"
        trigger="button"
        triggerLabel={t("looks.createALook")}
      />
    </div>
  );
};
