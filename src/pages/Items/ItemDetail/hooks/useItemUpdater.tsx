import { useCallback } from "react";
import { notification } from "antd";
import { useTranslation } from "react-i18next";

import { ItemInput } from "@type/itemTypes";
import { itemsStore } from "../../itemsStore";
import { saveItemChanges } from "../helpers/saveItemChanges";

/**
 * Returns a function saving changes on the selected item, with user feedback.
 * Resolves to `true` when the changes were saved.
 */
export const useItemUpdater = () => {
  const { t } = useTranslation();

  return useCallback(
    async (changes: ItemInput): Promise<boolean> => {
      const item = itemsStore.selectedItem;
      if (!item) return false;
      try {
        await saveItemChanges(item.id, changes);
        notification.success({
          message: t("main.changeSaved"),
          placement: "bottomRight",
        });
        return true;
      } catch (error) {
        notification.error({
          message: (error as Error).message,
          placement: "bottomRight",
        });
        return false;
      }
    },
    [t],
  );
};
