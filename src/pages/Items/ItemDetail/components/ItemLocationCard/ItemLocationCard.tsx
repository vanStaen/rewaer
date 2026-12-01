import React from "react";
import { EnvironmentOutlined, FileTextOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Item, ItemInput } from "@type/itemTypes";
import { DetailCard } from "../DetailCard/DetailCard";
import { EditableTextRow } from "./EditableTextRow";

import "./ItemLocationCard.less";

interface ItemLocationCardProps {
  item: Item;
  disabled: boolean;
  onChange: (changes: ItemInput) => Promise<boolean>;
}

export const ItemLocationCard: React.FC<ItemLocationCardProps> = ({
  item,
  disabled,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <DetailCard title={t("itemDetail.locationNotes")}>
      <div className="itemLocationCard__rows">
        <EditableTextRow
          icon={<EnvironmentOutlined />}
          label={t("itemDetail.location")}
          value={item.location}
          addLabel={t("itemDetail.addLocation")}
          placeholder={t("itemDetail.locationPlaceholder")}
          disabled={disabled}
          onSave={(location) => onChange({ location })}
        />
        <EditableTextRow
          icon={<FileTextOutlined />}
          label={t("itemDetail.notes")}
          value={item.notes}
          addLabel={t("itemDetail.addNote")}
          placeholder={t("itemDetail.notesPlaceholder")}
          multiline
          disabled={disabled}
          onSave={(notes) => onChange({ notes })}
        />
      </div>
    </DetailCard>
  );
};
