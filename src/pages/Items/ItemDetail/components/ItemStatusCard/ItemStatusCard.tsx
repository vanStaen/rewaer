import React from "react";
import { Select } from "antd";
import {
  CheckOutlined,
  ContainerOutlined,
  GlobalOutlined,
  LockOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Item, ItemInput } from "@type/itemTypes";
import { DetailCard, DetailRow } from "../DetailCard/DetailCard";
import { DEFAULT_STATUS, itemStatusCodes } from "../../helpers/itemLabels";

import "./ItemStatusCard.less";

interface ItemStatusCardProps {
  item: Item;
  isSharedItem: boolean;
  onChange: (changes: ItemInput) => void;
}

export const ItemStatusCard: React.FC<ItemStatusCardProps> = ({
  item,
  isSharedItem,
  onChange,
}) => {
  const { t } = useTranslation();
  const isLocked = isSharedItem || !item.active;
  const status = item.status || DEFAULT_STATUS;

  const selectProps = {
    variant: "borderless" as const,
    popupMatchSelectWidth: false,
    placement: "bottomRight" as const,
  };

  return (
    <DetailCard title={t("itemDetail.statusVisibility")}>
      <div className="itemStatusCard__rows">
        <DetailRow
          icon={<CheckOutlined />}
          label={t("itemDetail.availability")}
        >
          <Select
            {...selectProps}
            className={`itemStatusCard__select itemStatusCard__select--pill ${
              status === DEFAULT_STATUS ? "" : "itemStatusCard__select--neutral"
            }`}
            aria-label={t("itemDetail.availability")}
            value={status}
            disabled={isLocked}
            onChange={(value: string) => onChange({ status: value })}
            options={itemStatusCodes.map((code) => ({
              value: code,
              label: t(`itemDetail.status.${code}`),
            }))}
          />
        </DetailRow>
        <DetailRow
          icon={item.private ? <LockOutlined /> : <GlobalOutlined />}
          label={t("itemDetail.visibility")}
        >
          <Select
            {...selectProps}
            className="itemStatusCard__select"
            aria-label={t("itemDetail.visibility")}
            value={item.private}
            disabled={isLocked}
            onChange={(value: boolean) => onChange({ private: value })}
            options={[
              { value: false, label: t("itemDetail.public") },
              { value: true, label: t("itemDetail.private") },
            ]}
          />
        </DetailRow>
        <DetailRow
          icon={<ContainerOutlined />}
          label={t("itemDetail.organisation")}
        >
          <Select
            {...selectProps}
            className="itemStatusCard__select"
            aria-label={t("itemDetail.organisation")}
            value={item.active}
            disabled={isSharedItem}
            onChange={(value: boolean) => onChange({ active: value })}
            options={[
              { value: true, label: t("itemDetail.active") },
              { value: false, label: t("itemDetail.archived") },
            ]}
          />
        </DetailRow>
      </div>
    </DetailCard>
  );
};
