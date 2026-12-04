import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { itemsStore } from "../itemsStore";
import { ElementCard } from "@components/ElementCard/ElementCard";
import { Item } from "@type/itemTypes";
import { Look } from "@type/lookTypes";
import { getItemPath } from "../helpers/itemRoutes";

export interface ItemListProps {
  items: Item[];
}

export const ItemList: React.FC<ItemListProps> = observer(({ items }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const scrollEventHandler = (): void => {
      itemsStore.setLastKnownScrollPosition(window.scrollY);
    };
    window.addEventListener("scroll", scrollEventHandler);
    return () => {
      window.removeEventListener("scroll", scrollEventHandler);
    };
  }, []);

  // The card is shared with looks, but here it only ever shows items
  const showDetailView = (element: Item | Look): void => {
    itemsStore.setOriginalScrollPosition(itemsStore.lastKnownScrollPosition);
    itemsStore.setSelectedItem(element as Item);
    navigate(getItemPath(element.id));
  };

  if (items.length === 0) {
    return (
      <div className="items__empty" data-testid="items-empty">
        {t("items.noItems")}
      </div>
    );
  }

  return (
    <div className="items__grid">
      {items.map((item) => (
        <ElementCard
          key={item.id}
          element={item}
          type="items"
          showDetailView={showDetailView}
        />
      ))}
    </div>
  );
});
