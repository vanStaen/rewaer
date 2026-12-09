import React, { useRef, useState } from "react";
import { Spin } from "antd";
import { FileAddOutlined, SkinOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import {
  ACCEPTED_IMAGE_TYPES_ATTRIBUTE,
  isAcceptedImage,
} from "@helpers/picture/acceptedImageTypes";

interface ItemPicturePanelProps {
  /** Local preview of the chosen picture, empty when there is none */
  pictureUrl: string;
  /** The picture is being uploaded */
  isUploading?: boolean;
  onPictureChange: (file: File) => void;
  onRemove: () => void;
}

/**
 * Picture of the item: drop zone, then a preview of the chosen file (with a
 * spinner while it is uploaded).
 */
export const ItemPicturePanel: React.FC<ItemPicturePanelProps> = ({
  pictureUrl,
  isUploading = false,
  onPictureChange,
  onRemove,
}) => {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const pickFile = (file?: File) => {
    if (isAcceptedImage(file)) onPictureChange(file);
  };

  const preventDefaults = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const openFilePicker = () => inputRef.current?.click();

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPTED_IMAGE_TYPES_ATTRIBUTE}
      className="addItem__fileInput"
      onChange={(event) => {
        pickFile(event.target.files?.[0]);
        // allow choosing the same file again later
        event.target.value = "";
      }}
      data-testid="add-item-file-input"
      tabIndex={-1}
      aria-hidden="true"
    />
  );

  if (pictureUrl) {
    return (
      <div className="addItem__panel addItem__preview">
        {fileInput}
        <div className="addItem__previewFrame">
          <img
            src={pictureUrl}
            alt={t("addItem.pictureAlt")}
            className="addItem__previewImage"
          />
          {isUploading && (
            <div
              className="addItem__uploading"
              data-testid="add-item-uploading"
            >
              <Spin size="large" />
            </div>
          )}
        </div>
        <div className="addItem__previewActions">
          <button
            type="button"
            className="addItem__button addItem__button--secondary"
            onClick={openFilePicker}
          >
            {t("addItem.replacePicture")}
          </button>
          <button
            type="button"
            className="addItem__textButton"
            onClick={onRemove}
          >
            {t("addItem.remove")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`addItem__dropzone${
        isDragging ? " addItem__dropzone--dragging" : ""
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
      onDrop={(e) => {
        preventDefaults(e);
        setIsDragging(false);
        pickFile(e.dataTransfer?.files?.[0]);
      }}
      data-testid="add-item-dropzone"
    >
      {fileInput}
      <div className="addItem__dropzoneIcon">
        {isDragging ? <FileAddOutlined /> : <SkinOutlined />}
      </div>
      <h2 className="addItem__dropzoneTitle">{t("addItem.addPicture")}</h2>
      <p className="addItem__dropzoneText">{t("addItem.chooseOrDrag")}</p>
      <button
        type="button"
        className="addItem__button addItem__button--primary"
        onClick={openFilePicker}
      >
        {t("addItem.choosePicture")}
      </button>
      <p className="addItem__dropzoneHint">{t("addItem.pictureFormats")}</p>
    </div>
  );
};
