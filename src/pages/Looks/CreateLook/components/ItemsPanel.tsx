import React from "react";
import { PlusOutlined, SkinOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Item } from "@type/itemTypes";
import { ItemImage } from "./ItemImage";

interface ItemsPanelProps {
  selectedItems: Item[];
  getItemSubtitle: (item: Item) => string;
  onAddItems: () => void;
  onRemoveItem: (id: number) => void;
  /** Text of the empty panel (default: noItemsYetDesc) */
  emptyDescription?: string;
}

export const ItemsPanel: React.FC<ItemsPanelProps> = ({
  selectedItems,
  getItemSubtitle,
  onAddItems,
  onRemoveItem,
  emptyDescription,
}) => {
  const { t } = useTranslation();
  const count = selectedItems.length;
  // Show at most 6 pieces in the preview
  const previewItems = selectedItems.slice(0, 6);
  const gridClass =
    count <= 1
      ? "createLook__collage--single"
      : count === 2
        ? "createLook__collage--two"
        : count === 3
          ? "createLook__collage--three"
          : count === 4
            ? "createLook__collage--four"
            : "createLook__collage--many";

  return (
    <div className="createLook__panel createLook__itemsPanel">
      <div className="createLook__panelHeader">
        <h2 className="createLook__panelTitle">{t("createLook.yourLook")}</h2>
        <button
          type="button"
          className="createLook__button createLook__button--secondary createLook__button--small"
          onClick={onAddItems}
          data-testid="create-look-add-items"
        >
          <PlusOutlined />
          {t("createLook.addItems")}
        </button>
      </div>

      {count === 0 ? (
        <div className="createLook__itemsEmpty">
          <div className="createLook__dropzoneIcon">
            <SkinOutlined />
          </div>
          <h3 className="createLook__itemsEmptyTitle">
            {t("createLook.noItemsYet")}
          </h3>
          <p className="createLook__dropzoneText">
            {emptyDescription ?? t("createLook.noItemsYetDesc")}
          </p>
          <button
            type="button"
            className="createLook__button createLook__button--primary"
            onClick={onAddItems}
          >
            {t("createLook.chooseItems")}
          </button>
        </div>
      ) : (
        <>
          <div className={`createLook__collage ${gridClass}`}>
            {previewItems.map((item) => (
              <ItemImage
                key={item.id}
                item={item}
                size="m"
                className="createLook__collageTile"
              />
            ))}
          </div>

          <p className="createLook__selectedCount">
            {t("createLook.itemsSelected", { count })}
          </p>
          <ul className="createLook__selectedList">
            {selectedItems.map((item) => (
              <li key={item.id} className="createLook__selectedRow">
                <ItemImage
                  item={item}
                  size="t"
                  className="createLook__selectedThumb"
                />
                <div className="createLook__selectedInfo">
                  <span className="createLook__selectedTitle">
                    {item.title}
                  </span>
                  <span className="createLook__selectedMeta">
                    {getItemSubtitle(item)}
                  </span>
                </div>
                <button
                  type="button"
                  className="createLook__textButton"
                  onClick={() => onRemoveItem(Number(item.id))}
                  aria-label={`${t("createLook.remove")} ${item.title}`}
                >
                  {t("createLook.remove")}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};
