import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { postPicture } from "@helpers/picture/postPicture";
import { deletePicture } from "@helpers/picture/deletePicture";
import { notifyError } from "@helpers/notifyError";
import { MOODBOARD_BUCKET } from "@type/inspirationTypes";

/**
 * Picture of an inspiration being added: shown at once from the file, and
 * uploaded to the moodboard bucket (in the folder of the uploader).
 * An upload that never becomes an inspiration is deleted when the picture is
 * replaced or removed, or when the component unmounts.
 */
export const useInspirationPicture = () => {
  const { t } = useTranslation();
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [mediaId, setMediaId] = useState<string>("");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  // Upload not saved as an inspiration yet
  const pendingRef = useRef<string>("");
  // Ignore the answer of an upload when another picture was chosen since
  const uploadCountRef = useRef<number>(0);

  const discardPending = () => {
    if (pendingRef.current) {
      deletePicture(pendingRef.current, MOODBOARD_BUCKET);
      pendingRef.current = "";
    }
  };

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  useEffect(() => discardPending, []);

  const choose = async (file: File) => {
    discardPending();
    const upload = ++uploadCountRef.current;
    setPreviewUrl(URL.createObjectURL(file));
    setMediaId("");
    setIsUploading(true);
    try {
      const res: { path?: unknown } = await postPicture(file, MOODBOARD_BUCKET);
      if (!res?.path || typeof res.path !== "string") {
        throw new Error("Upload failed");
      }
      if (upload !== uploadCountRef.current) {
        deletePicture(res.path, MOODBOARD_BUCKET);
        return;
      }
      pendingRef.current = res.path;
      setMediaId(res.path);
    } catch (err) {
      if (upload !== uploadCountRef.current) return;
      console.error(err);
      notifyError(err, t("main.uploadFail"));
      setPreviewUrl("");
    }
    if (upload === uploadCountRef.current) setIsUploading(false);
  };

  const remove = () => {
    uploadCountRef.current++;
    discardPending();
    setPreviewUrl("");
    setMediaId("");
    setIsUploading(false);
  };

  /** The picture now belongs to a saved inspiration: keep it */
  const markSaved = () => {
    pendingRef.current = "";
  };

  return { previewUrl, mediaId, isUploading, choose, remove, markSaved };
};
