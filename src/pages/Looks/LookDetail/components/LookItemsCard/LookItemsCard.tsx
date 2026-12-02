import React from "react";
import { Spin } from "antd";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Item } from "@type/itemTypes";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { ItemImage } from "../../../CreateLook/components/ItemImage";

import "./LookItemsCard.less";

interface LookItemsCardProps {
  items: Item[];
  /** Number of items of the look, known before the wardrobe is loaded */
  itemCount: number;
  isLoading: boolean;
  canEdit: boolean;
  getItemSubtitle: (item: Item) => string;
  onEditItems: () => void;
  onRemoveItem: (id: number) => void;
}

export const LookItemsCard: React.FC<LookItemsCardProps> = ({
  items,
  itemCount,
  isLoading,
  canEdit,
  getItemSubtitle,
  onEditItems,
  onRemoveItem,
}) => {
  const { t } = useTranslation();
  const count = isLoading ? itemCount : items.length;

  return (
    <DetailCard
      className="lookItemsCard"
      title={t("lookDetail.itemsInLook")}
      description={
        count === 0
          ? t("lookDetail.noItems")
          : t("lookDetail.itemsCount", { count })
      }
      action={
        canEdit && (
          <button
            type="button"
            className="lookItemsCard__edit"
            onClick={onEditItems}
          >
            {count === 0 ? <PlusOutlined /> : <EditOutlined />}
            {count === 0 ? t("lookDetail.addItems") : t("lookDetail.editItems")}
          </button>
        )
      }
    >
      {isLoading && count > 0 && (
        <div className="lookItemsCard__loading">
          <Spin />
        </div>
      )}
      {!isLoading && count > 0 && (
        <ul className="lookItemsCard__list">
          {items.map((item) => (
            <li key={item.id} className="lookItemsCard__row">
              <ItemImage
                item={item}
                size="t"
                className="lookItemsCard__thumb"
              />
              <div className="lookItemsCard__info">
                <span className="lookItemsCard__title">{item.title}</span>
                {getItemSubtitle(item) && (
                  <span className="lookItemsCard__meta">
                    {getItemSubtitle(item)}
                  </span>
                )}
              </div>
              {canEdit && (
                <button
                  type="button"
                  className="detailLink lookItemsCard__remove"
                  onClick={() => onRemoveItem(Number(item.id))}
                  aria-label={`${t("lookDetail.remove")} ${item.title}`}
                >
                  {t("lookDetail.remove")}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </DetailCard>
  );
};
