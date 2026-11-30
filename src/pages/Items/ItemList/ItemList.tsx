import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { itemsStore } from "../itemsStore";
import { ItemCard } from "../ItemCard/ItemCard";
import { Item } from "@type/itemTypes";

export interface ItemListProps {
  items: Item[];
}

export const ItemList: React.FC<ItemListProps> = observer(({ items }) => {
  const { t } = useTranslation();

  useEffect(() => {
    const scrollEventHandler = (): void => {
      itemsStore.setLastKnownScrollPosition(window.scrollY);
    };
    window.addEventListener("scroll", scrollEventHandler);
    return () => {
      window.removeEventListener("scroll", scrollEventHandler);
    };
  }, []);

  const showDetailView = (item: Item): void => {
    itemsStore.setSelectedItem(item);
    itemsStore.setOriginalScrollPosition(itemsStore.lastKnownScrollPosition);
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
        <ItemCard key={item.id} item={item} showDetailView={showDetailView} />
      ))}
    </div>
  );
});
