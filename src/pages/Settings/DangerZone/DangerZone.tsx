import React from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { DeleteAccountButton } from "./DeleteAccountButton/DeleteAccountButton";

import "./DangerZone.less";

export const DangerZone: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <DetailCard
      className="dangerZone"
      title={t("settings.dangerZone")}
      description={t("settings.deleteAccountDescription")}
    >
      <DeleteAccountButton />
    </DetailCard>
  );
});
