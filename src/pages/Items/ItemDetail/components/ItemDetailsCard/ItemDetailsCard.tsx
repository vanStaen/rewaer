import React from "react";
import { useTranslation } from "react-i18next";

import { DetailCard } from "../DetailCard/DetailCard";

import "./ItemDetailsCard.less";

export interface ItemDetailField {
  key: string;
  label: string;
  /** Text, or an element (e.g. a link); null shows "—" */
  value: React.ReactNode;
}

interface ItemDetailsCardProps {
  fields: ItemDetailField[];
  /** Card title, "Item details" by default */
  title?: string;
}

export const ItemDetailsCard: React.FC<ItemDetailsCardProps> = ({
  fields,
  title,
}) => {
  const { t } = useTranslation();

  return (
    <DetailCard title={title ?? t("itemDetail.itemDetails")}>
      <dl className="itemDetailsCard__grid">
        {fields.map(({ key, label, value }) => (
          <div className="itemDetailsCard__field" key={key}>
            <dt className="itemDetailsCard__label">{label}</dt>
            <dd
              className={`itemDetailsCard__value ${
                value ? "" : "itemDetailsCard__value--empty"
              }`.trim()}
            >
              {value ?? "—"}
            </dd>
          </div>
        ))}
      </dl>
    </DetailCard>
  );
};
