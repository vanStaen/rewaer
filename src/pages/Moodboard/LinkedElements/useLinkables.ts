import { useCallback } from "react";

import { userStore } from "@stores/userStore/userStore.js";
import { itemsStore } from "@pages/Items/itemsStore";
import { looksStore } from "@pages/Looks/looksStore";
import {
  getCategoryLabel,
  Language,
} from "@pages/Items/ItemDetail/helpers/itemLabels";
import { LinkedItem } from "@type/inspirationTypes";

/**
 * Subtitle of an item in the picker: its category, in the language of the
 * user. `gender` is the one of the owner of the items.
 */
export const useItemSubtitle = (gender?: number | null) => {
  const language = (userStore.language ?? "en") as Language;
  return useCallback(
    (item: LinkedItem) =>
      getCategoryLabel(item.category, gender ?? null, language) ?? "",
    [gender, language],
  );
};

/**
 * The active items and looks of the logged-in user, which their own
 * inspirations can be linked to. `load` fetches them when needed. To be
 * used in an observer component.
 */
export const useOwnLinkables = () => {
  const load = useCallback(() => {
    if (itemsStore.items.length === 0 || itemsStore.isOutOfDate) {
      itemsStore.loadItems();
    }
    if (looksStore.looks.length === 0 || looksStore.isOutOfDate) {
      looksStore.loadLooks();
    }
  }, []);
  // The items shared with the user are not theirs
  const items = itemsStore.items.filter(
    (item) =>
      item.active &&
      (!item.user?.id || Number(item.user.id) === Number(userStore.id)),
  );
  const looks = looksStore.looks.filter((look) => look.active);
  return {
    items,
    looks,
    isLoading: itemsStore.isLoading || looksStore.isLoading,
    load,
  };
};
