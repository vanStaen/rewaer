import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { postPicture } from "@helpers/picture/postPicture";
import { deletePicture } from "@helpers/picture/deletePicture";
import { notifyError } from "@helpers/notifyError";

/**
 * Picture of an element being added (item, inspiration…): shown at once from
 * the file, and uploaded to the given bucket.
 * An upload that never gets saved is deleted when the picture is replaced or
 * removed, or when the component unmounts.
 */
export const usePendingPicture = (bucket: string) => {
  const { t } = useTranslation();
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [mediaId, setMediaId] = useState<string>("");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  // Upload not saved yet
  const pendingRef = useRef<string>("");
  // Ignore the answer of an upload when another picture was chosen since
  const uploadCountRef = useRef<number>(0);

  const discardPending = () => {
    if (pendingRef.current) {
      deletePicture(pendingRef.current, bucket);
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
      const res: { path?: unknown } = await postPicture(file, bucket);
      if (!res?.path || typeof res.path !== "string") {
        throw new Error("Upload failed");
      }
      if (upload !== uploadCountRef.current) {
        deletePicture(res.path, bucket);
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

  /** The picture now belongs to a saved element: keep it */
  const markSaved = () => {
    pendingRef.current = "";
  };

  return { previewUrl, mediaId, isUploading, choose, remove, markSaved };
};
