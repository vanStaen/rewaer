import { useCallback } from "react";
import { notification } from "antd";
import { useTranslation } from "react-i18next";

import { looksStore } from "../../looksStore";
import { LookChanges, saveLookChanges } from "../helpers/saveLookChanges";
import { notifyError } from "@helpers/notifyError";

/**
 * Returns a function saving changes on the selected look, with user feedback.
 * Resolves to `true` when the changes were saved.
 */
export const useLookUpdater = () => {
  const { t } = useTranslation();

  return useCallback(
    async (changes: LookChanges): Promise<boolean> => {
      const look = looksStore.selectedLook;
      if (!look) return false;
      try {
        await saveLookChanges(look.id, changes);
        notification.success({
          message: t("main.changeSaved"),
          placement: "bottomRight",
        });
        return true;
      } catch (error) {
        notifyError(error);
        return false;
      }
    },
    [t],
  );
};
