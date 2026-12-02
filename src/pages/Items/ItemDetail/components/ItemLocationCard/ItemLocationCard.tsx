import React from "react";
import {
  EnvironmentOutlined,
  FileTextOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import { notification } from "antd";
import { useTranslation } from "react-i18next";

import { Item, ItemInput } from "@type/itemTypes";
import { displayLink, normalizeLink } from "@helpers/normalizeLink";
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

  const saveLink = async (value: string): Promise<boolean> => {
    if (!value) return onChange({ link: "" });
    const link = normalizeLink(value);
    if (!link) {
      notification.error({
        message: t("itemDetail.linkInvalid"),
        placement: "bottomRight",
      });
      return false;
    }
    return onChange({ link });
  };

  const renderLink = (value: string) => {
    const href = normalizeLink(value);
    if (!href) return value;
    return (
      <a
        className="itemLocationCard__link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={href}
      >
        {displayLink(href)}
      </a>
    );
  };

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
          icon={<LinkOutlined />}
          label={t("itemDetail.link")}
          value={item.link}
          addLabel={t("itemDetail.addLink")}
          placeholder={t("itemDetail.linkPlaceholder")}
          disabled={disabled}
          renderValue={renderLink}
          singleLine
          onSave={saveLink}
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
