import React from "react";
import { useTranslation } from "react-i18next";

import { UploadModal } from "@components/UploadModal/UploadModal";

import "./CreateLookCard.less";

export const CreateLookCard: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section className="createLookCard">
      <h2 className="createLookCard__title">{t("itemDetail.ctaTitle")}</h2>
      <p className="createLookCard__text">{t("itemDetail.ctaText")}</p>
      <UploadModal
        page="looks"
        trigger="button"
        triggerLabel={t("looks.createALook")}
      />
    </section>
  );
};
