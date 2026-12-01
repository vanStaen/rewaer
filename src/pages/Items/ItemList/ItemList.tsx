import React, { useCallback } from "react";
import { observer } from "mobx-react";

import { itemsStore } from "../itemsStore";
import { archiveItem } from "../actions/archiveItem";
import { deleteItem } from "../actions/deleteItem";
import { updateFavoriteItem } from "../actions/updateFavoriteItem";
import { updatePrivateItem } from "../actions/updatePrivateItem";
import { WardrobeList } from "@components/Wardrobe/WardrobeList";
import { WardrobeCardActions } from "@components/Wardrobe/wardrobeTypes";
import { Item } from "@type/itemTypes";

export interface ItemListProps {
  items: Item[];
}

const itemActions: WardrobeCardActions = {
  updateFavorite: updateFavoriteItem,
  updatePrivate: updatePrivateItem,
  archive: archiveItem,
  remove: deleteItem,
  onPrivateCountChange: (delta) =>
    itemsStore.setNumberOfPrivateItem(itemsStore.numberOfPrivateItem + delta),
  onChanged: () => itemsStore.setIsOutOfDate(true),
};

export const getItemMissingInfo = (item: Item): string[] =>
  [
    item.brand === null && "Brand",
    item.category === null && "Category",
    !!item.colors && item.colors.length === 0 && "Color",
    item.pattern === null && "Pattern",
  ].filter((label): label is string => Boolean(label));

export const ItemList: React.FC<ItemListProps> = observer(({ items }) => {
  const showDetailView = useCallback((item: Item): void => {
    itemsStore.setSelectedItem(item);
    itemsStore.setOriginalScrollPosition(itemsStore.lastKnownScrollPosition);
  }, []);

  const onScroll = useCallback((scrollY: number): void => {
    itemsStore.setLastKnownScrollPosition(scrollY);
  }, []);

  return (
    <WardrobeList<Item>
      page="items"
      elements={items}
      actions={itemActions}
      showDetailView={showDetailView}
      onScroll={onScroll}
      getMissingInfo={getItemMissingInfo}
    />
  );
});
