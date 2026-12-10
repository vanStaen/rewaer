import React from "react";
import { notification } from "antd";

import { notifyError } from "@helpers/notifyError";
import { postPicture } from "@helpers/picture/postPicture";
import {
  pictureCrop,
  pictureFlip,
  pictureRemoveBackground,
  pictureRotate,
  pictureWhiteBalance,
} from "./pictureTransform";
import { CropArea } from "./ImageCropModal/cropArea";
import { updateLook } from "../../pages/Looks/lookApi";
import { updateItem } from "../../pages/Items/itemApi";
import { looksStore } from "../../pages/Looks/looksStore";
import { itemsStore } from "../../pages/Items/itemsStore";

type Page = "looks" | "items" | "moodboard";
type SetLoading = (loading: boolean) => void;
/**
 * Saves the new picture of the element, instead of updating the look or
 * item (e.g. an inspiration of the moodboard). With `replaceOriginal`, the
 * picture is a replacement uploaded by the user, which becomes the new
 * original (nothing left to restore).
 */
export type MediaChange = (
  mediaId: string,
  replaceOriginal?: boolean,
) => Promise<void>;

/** Saves the new picture on the element and flags its list for a refresh. */
const setElementMedia = async (
  page: Page,
  elementId: number | string,
  mediaId: string,
  onMediaChange?: MediaChange,
  replaceOriginal = false,
): Promise<void> => {
  const changes = replaceOriginal ? { mediaId, replaceOriginal } : { mediaId };
  if (onMediaChange) {
    await onMediaChange(mediaId, replaceOriginal);
  } else if (page === "looks") {
    await updateLook(elementId, changes);
    looksStore.setIsOutOfDate(true);
  } else {
    await updateItem(elementId, changes);
    itemsStore.setIsOutOfDate(true);
  }
};

/** Runs `action` with the loading flag set, telling the user about any error. */
const withLoading = async (
  setIsLoading: SetLoading,
  action: () => Promise<void>,
): Promise<void> => {
  setIsLoading(true);
  try {
    await action();
  } catch (e) {
    console.error(e);
    notifyError(e);
  }
  setIsLoading(false);
};

export const rotateHandler = async (
  page: Page,
  selectedElement: any,
  isLoading: boolean,
  setIsLoading: SetLoading,
  onMediaChange?: MediaChange,
): Promise<void> => {
  if (isLoading) return;
  await withLoading(setIsLoading, async () => {
    const mediaId = await pictureRotate(selectedElement.mediaId, page, 1);
    await setElementMedia(page, selectedElement.id, mediaId, onMediaChange);
  });
};

export const flipHandler = async (
  page: Page,
  selectedElement: any,
  isMirror: boolean,
  isLoading: boolean,
  setIsLoading: SetLoading,
  onMediaChange?: MediaChange,
): Promise<void> => {
  if (isLoading) return;
  await withLoading(setIsLoading, async () => {
    const mediaId = await pictureFlip(selectedElement.mediaId, page, isMirror);
    await setElementMedia(page, selectedElement.id, mediaId, onMediaChange);
  });
};

export const cropHandler = async (
  page: Page,
  selectedElement: any,
  area: CropArea,
  isLoading: boolean,
  setIsLoading: SetLoading,
  t: (key: string) => string,
  onMediaChange?: MediaChange,
): Promise<void> => {
  if (isLoading) return;
  await withLoading(setIsLoading, async () => {
    try {
      const mediaId = await pictureCrop(
        selectedElement.mediaId,
        page,
        area.left,
        area.top,
        area.width,
        area.height,
      );
      await setElementMedia(page, selectedElement.id, mediaId, onMediaChange);
      notification.success({
        message: t("main.success"),
        description: t("main.imageCropped"),
        placement: "bottomRight",
      });
    } catch (e) {
      notifyError(e, t("main.errorCroppingImage"));
      console.error(e);
    }
  });
};

export const removeBackgroundHandler = async (
  page: Page,
  selectedElement: any,
  isLoading: boolean,
  setIsLoading: SetLoading,
  t: (key: string) => string,
  onMediaChange?: MediaChange,
): Promise<void> => {
  if (isLoading) return;
  await withLoading(setIsLoading, async () => {
    try {
      const mediaId = await pictureRemoveBackground(
        selectedElement.mediaId,
        page,
      );
      await setElementMedia(page, selectedElement.id, mediaId, onMediaChange);
      notification.success({
        message: t("main.success"),
        description: t("main.backgroundRemoved"),
        placement: "bottomRight",
      });
    } catch (e) {
      notifyError(e, t("main.errorRemovingBackground"));
      console.error(e);
    }
  });
};

export const whiteBalanceHandler = async (
  page: Page,
  selectedElement: any,
  isLoading: boolean,
  setIsLoading: SetLoading,
  t: (key: string) => string,
  onMediaChange?: MediaChange,
): Promise<void> => {
  if (isLoading) return;
  await withLoading(setIsLoading, async () => {
    try {
      const mediaId = await pictureWhiteBalance(selectedElement.mediaId, page);
      await setElementMedia(page, selectedElement.id, mediaId, onMediaChange);
      notification.success({
        message: t("main.success"),
        description: t("main.whiteBalanceAdjusted"),
        placement: "bottomRight",
      });
    } catch (e) {
      notifyError(e, t("main.errorAdjustingWhiteBalance"));
      console.error(e);
    }
  });
};

export const restoreHandler = async (
  page: Page,
  selectedElement: any,
  isLoading: boolean,
  setIsLoading: SetLoading,
  onMediaChange?: MediaChange,
): Promise<void> => {
  const canRestore =
    selectedElement.originalMediaId &&
    selectedElement.originalMediaId !== selectedElement.mediaId;
  if (isLoading || !canRestore) return;
  await withLoading(setIsLoading, () =>
    setElementMedia(
      page,
      selectedElement.id,
      selectedElement.originalMediaId,
      onMediaChange,
    ),
  );
};

export const fileSelectHandler = async (
  event: React.ChangeEvent<HTMLInputElement>,
  page: Page,
  selectedElement: any,
  setIsLoading: SetLoading,
  onMediaChange?: MediaChange,
): Promise<void> => {
  const file = event.target.files?.[0];
  if (!file) return;
  await withLoading(setIsLoading, async () => {
    const res = await postPicture(file, page);
    if (!res?.path || typeof res.path !== "string") {
      throw new Error(res?.error ?? "Upload failed");
    }
    // A replacement picture becomes the new original
    await setElementMedia(
      page,
      selectedElement.id,
      res.path,
      onMediaChange,
      true,
    );
  });
};
