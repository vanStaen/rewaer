import React, { useCallback, useEffect, useState } from "react";
import { notification } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { MOODBOARD_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { ApiError } from "@helpers/errors";
import {
  fetchSavedLookIds,
  saveLookToMoodboard,
} from "@pages/Moodboard/moodboardApi";

/**
 * The looks of other users the user saved on their moodboard (loaded when
 * `enabled`), and the save of one more.
 */
export const useSavedLooks = (enabled: boolean) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  // Saved here: one more repost than the look was loaded with
  const [savedHere, setSavedHere] = useState<Set<string>>(new Set());
  // Look being saved
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let isMounted = true;
    (async () => {
      try {
        const ids = await fetchSavedLookIds();
        if (isMounted) setSavedIds(new Set((ids ?? []).map(String)));
      } catch (err) {
        // Without them, the looks only show as saved once saved here
        console.error(err);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [enabled]);

  const markSaved = (id: string) =>
    setSavedIds((previous) => new Set(previous).add(id));

  const save = useCallback(
    async (lookId: number | string) => {
      const id = String(lookId);
      setBusyId(id);
      try {
        await saveLookToMoodboard(id);
        markSaved(id);
        setSavedHere((previous) => new Set(previous).add(id));
        const key = `save-look-${id}`;
        notification.success({
          key,
          message: (
            <>
              {t("elementViewer.saveLookDonePrefix")}
              <a
                href={MOODBOARD_PATH}
                onClick={(e) => {
                  e.preventDefault();
                  notification.destroy(key);
                  navigate(MOODBOARD_PATH);
                }}
              >
                {t("elementViewer.saveLookDoneLink")}
              </a>
              {t("elementViewer.saveLookDoneSuffix")}
            </>
          ),
          placement: "bottomRight",
        });
      } catch (err) {
        // Saved before (in another tab…): it is on the moodboard
        if (err instanceof ApiError && err.status === 409) {
          markSaved(id);
        } else {
          notifyError(err, t("elementViewer.saveLookFailed"));
        }
      }
      setBusyId(null);
    },
    [t, navigate],
  );

  return {
    isSaved: (lookId: number | string) => savedIds.has(String(lookId)),
    isBusy: (lookId: number | string) => busyId === String(lookId),
    /** Reposts of the look: `loaded`, plus the save made here */
    repostCount: (lookId: number | string, loaded?: number | null) =>
      (loaded ?? 0) + (savedHere.has(String(lookId)) ? 1 : 0),
    save,
  };
};
