import React from "react";
import { EditOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Item } from "@type/itemTypes";
import { ItemActionsMenu } from "./ItemActionsMenu";

import "./ItemHeader.less";

interface ItemHeaderProps {
  item: Item;
  subtitle: string[];
  isSharedItem: boolean;
  onEdit: () => void;
}

export const ItemHeader: React.FC<ItemHeaderProps> = ({
  item,
  subtitle,
  isSharedItem,
  onEdit,
}) => {
  const { t } = useTranslation();

  return (
    <header className="itemHeader">
      <div className="itemHeader__text">
        {item.brand && <p className="itemHeader__brand">{item.brand}</p>}
        <h1 className="itemHeader__title">{item.title}</h1>
        {subtitle.length > 0 && (
          <p className="itemHeader__subtitle">
            {subtitle.map((part, index) => (
              <React.Fragment key={`${part}-${index}`}>
                {index > 0 && (
                  <span className="itemHeader__separator" aria-hidden="true">
                    /
                  </span>
                )}
                {part}
              </React.Fragment>
            ))}
          </p>
        )}
        {isSharedItem && (
          <p className="itemHeader__sharedBy">
            {t("itemDetail.sharedBy", { userName: item.user?.userName })}
          </p>
        )}
      </div>

      {!isSharedItem && (
        <div className="itemHeader__actions">
          <button
            type="button"
            className="itemHeader__button"
            onClick={onEdit}
            disabled={!item.active}
          >
            <EditOutlined />
            {t("itemDetail.editItem")}
          </button>
          <ItemActionsMenu item={item} />
        </div>
      )}
    </header>
  );
};
