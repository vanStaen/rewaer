import React, { useRef, useState } from "react";
import { Spin } from "antd";
import { CameraOutlined, FileAddOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { ACCEPTED_IMAGE_TYPES_ATTRIBUTE } from "@helpers/picture/acceptedImageTypes";

import { postPicture } from "@helpers/picture/postPicture";
import { notifyError } from "@helpers/notifyError";

interface PhotoPanelProps {
  mediaUrl: string;
  isLoadingPreview: boolean;
  onUploaded: (mediaId: string) => void;
  onRemove: () => void;
}

/**
 * Upload area of the "From a photo" mode. Upload logic mirrors
 * the former upload modal: the file is posted to the "looks" bucket and the
 * returned path is used as mediaId of the new look.
 */
export const PhotoPanel: React.FC<PhotoPanelProps> = ({
  mediaUrl,
  isLoadingPreview,
  onUploaded,
  onRemove,
}) => {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const uploadFile = async (file?: File) => {
    if (!file) return;
    setIsUploading(true);
    try {
      const res: any = await postPicture(file, "looks");
      const mediaPath = res?.path;
      if (!mediaPath || typeof mediaPath !== "string") {
        throw new Error("Upload failed");
      }
      onUploaded(mediaPath);
    } catch (err) {
      notifyError(err, t("main.uploadFail"));
      console.error(err);
    }
    setIsUploading(false);
  };

  const fileSelectHandler = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    // allow selecting the same file again later
    event.target.value = "";
    await uploadFile(file);
  };

  const openFilePicker = () => inputRef.current?.click();

  const preventDefaults = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = async (e: React.DragEvent<HTMLElement>) => {
    preventDefaults(e);
    setIsDragging(false);
    if (isUploading) return;
    await uploadFile(e.dataTransfer?.files?.[0]);
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPTED_IMAGE_TYPES_ATTRIBUTE}
      className="createLook__fileInput"
      onChange={fileSelectHandler}
      data-testid="create-look-file-input"
      tabIndex={-1}
      aria-hidden="true"
    />
  );

  if (mediaUrl || isLoadingPreview) {
    return (
      <div className="createLook__panel createLook__photoPreview">
        {fileInput}
        <div className="createLook__previewFrame">
          {isLoadingPreview || isUploading ? (
            <Spin size="large" />
          ) : (
            <img
              src={mediaUrl}
              alt={t("createLook.photoAlt")}
              className="createLook__previewImage"
            />
          )}
        </div>
        <div className="createLook__photoActions">
          <button
            type="button"
            className="createLook__button createLook__button--secondary"
            onClick={openFilePicker}
            disabled={isUploading || isLoadingPreview}
          >
            {t("createLook.replacePhoto")}
          </button>
          <button
            type="button"
            className="createLook__textButton"
            onClick={onRemove}
            disabled={isUploading || isLoadingPreview}
          >
            {t("createLook.remove")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`createLook__dropzone${
        isDragging ? " createLook__dropzone--dragging" : ""
      }`}
      onDragEnter={(e) => {
        preventDefaults(e);
        setIsDragging(true);
      }}
      onDragOver={preventDefaults}
      onDragLeave={(e) => {
        preventDefaults(e);
        setIsDragging(false);
      }}
      onDrop={handleDrop}
      data-testid="create-look-dropzone"
    >
      {fileInput}
      {isUploading ? (
        <div className="createLook__dropzoneContent">
          <Spin size="large" />
          <p className="createLook__dropzoneText">{t("main.uploading")}…</p>
        </div>
      ) : (
        <div className="createLook__dropzoneContent">
          <div className="createLook__dropzoneIcon">
            {isDragging ? <FileAddOutlined /> : <CameraOutlined />}
          </div>
          <h2 className="createLook__dropzoneTitle">
            {t("createLook.startWithPhoto")}
          </h2>
          <p className="createLook__dropzoneText">
            {t("createLook.chooseOrDrag")}
          </p>
          <button
            type="button"
            className="createLook__button createLook__button--primary"
            onClick={openFilePicker}
          >
            {t("createLook.choosePhoto")}
          </button>
          <p className="createLook__dropzoneHint">
            {t("createLook.photoBecomesCover")}
          </p>
        </div>
      )}
    </div>
  );
};
