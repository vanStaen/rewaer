import React from "react";
import { Select } from "antd";
import {
  ContainerOutlined,
  GlobalOutlined,
  LockOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Look } from "@type/lookTypes";
import {
  DetailCard,
  DetailRow,
} from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { LookChanges } from "../../helpers/saveLookChanges";

import "@pages/Items/ItemDetail/components/ItemStatusCard/ItemStatusCard.less";

interface LookStatusCardProps {
  look: Look;
  isSharedLook: boolean;
  onChange: (changes: LookChanges) => void;
}

export const LookStatusCard: React.FC<LookStatusCardProps> = ({
  look,
  isSharedLook,
  onChange,
}) => {
  const { t } = useTranslation();

  const selectProps = {
    variant: "borderless" as const,
    popupMatchSelectWidth: false,
    placement: "bottomRight" as const,
  };

  return (
    <DetailCard title={t("lookDetail.statusVisibility")}>
      <div className="itemStatusCard__rows">
        <DetailRow
          icon={look.private ? <LockOutlined /> : <GlobalOutlined />}
          label={t("lookDetail.visibility")}
        >
          <Select
            {...selectProps}
            className={`itemStatusCard__select itemStatusCard__select--pill ${
              look.private ? "itemStatusCard__select--neutral" : ""
            }`}
            aria-label={t("lookDetail.visibility")}
            value={Boolean(look.private)}
            disabled={isSharedLook || !look.active}
            onChange={(value: boolean) => onChange({ private: value })}
            options={[
              { value: false, label: t("lookDetail.public") },
              { value: true, label: t("lookDetail.private") },
            ]}
          />
        </DetailRow>
        <DetailRow
          icon={<ContainerOutlined />}
          label={t("lookDetail.organisation")}
        >
          <Select
            {...selectProps}
            className="itemStatusCard__select"
            aria-label={t("lookDetail.organisation")}
            value={look.active}
            disabled={isSharedLook}
            onChange={(value: boolean) => onChange({ active: value })}
            options={[
              { value: true, label: t("lookDetail.active") },
              { value: false, label: t("lookDetail.archived") },
            ]}
          />
        </DetailRow>
      </div>
    </DetailCard>
  );
};
