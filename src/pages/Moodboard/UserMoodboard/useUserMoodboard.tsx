import React, { useCallback, useEffect, useState } from "react";
import { notification } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { MOODBOARD_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { Inspiration } from "@type/inspirationTypes";
import { fetchUserMoodboard, repostInspiration } from "../moodboardApi";

/**
 * The public inspirations of the moodboard of `userName`, loaded when
 * `enabled`, and the repost of one of them on the user's own moodboard.
 */
export const useUserMoodboard = (userName: string, enabled = true) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [inspirations, setInspirations] = useState<Inspiration[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<unknown>(null);
  // Inspiration being reposted
  const [busyId, setBusyId] = useState<Inspiration["id"] | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setInspirations(await fetchUserMoodboard(userName));
    } catch (err) {
      console.error(err);
      setError(err);
    }
    setIsLoading(false);
  }, [userName]);

  useEffect(() => {
    if (enabled && userName) load();
  }, [load, enabled, userName]);

  const repost = async (inspiration: Inspiration) => {
    setBusyId(inspiration.id);
    try {
      await repostInspiration(inspiration.id);
      setInspirations((prev) =>
        prev.map((i) =>
          i.id === inspiration.id ? { ...i, reposted: true } : i,
        ),
      );
      const key = `repost-${inspiration.id}`;
      notification.success({
        key,
        message: (
          <>
            {t("moodboard.repostDonePrefix")}
            <a
              href={MOODBOARD_PATH}
              onClick={(e) => {
                e.preventDefault();
                notification.destroy(key);
                navigate(MOODBOARD_PATH);
              }}
            >
              {t("moodboard.repostDoneLink")}
            </a>
            {t("moodboard.repostDoneSuffix")}
          </>
        ),
        placement: "bottomRight",
      });
    } catch (err) {
      notifyError(err, t("moodboard.repostFailed"));
    }
    setBusyId(null);
  };

  /** The viewer loaded, added or deleted comments of an inspiration */
  const setCommentCount = useCallback(
    (id: Inspiration["id"], commentCount: number) => {
      setInspirations((prev) =>
        prev.map((i) =>
          i.id === id && i.commentCount !== commentCount
            ? { ...i, commentCount }
            : i,
        ),
      );
    },
    [],
  );

  return {
    inspirations,
    isLoading,
    error,
    load,
    busyId,
    repost,
    setCommentCount,
  };
};
