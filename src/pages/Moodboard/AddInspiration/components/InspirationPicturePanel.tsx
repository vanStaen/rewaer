import React, { useRef, useState } from "react";
import { Spin } from "antd";
import { FileAddOutlined, PictureOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import {
  ACCEPTED_IMAGE_TYPES_ATTRIBUTE,
  isAcceptedImage,
} from "@helpers/picture/acceptedImageTypes";

interface InspirationPicturePanelProps {
  /** Local preview of the chosen picture, empty when there is none */
  pictureUrl: string;
  /** The picture is being uploaded */
  isUploading?: boolean;
  onPictureChange: (file: File) => void;
  onRemove: () => void;
}

/**
 * Picture of the inspiration: drop zone, then a preview of the chosen file
 * (with a spinner while it is uploaded).
 */
export const InspirationPicturePanel: React.FC<
  InspirationPicturePanelProps
> = ({ pictureUrl, isUploading = false, onPictureChange, onRemove }) => {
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
      className="addInspiration__fileInput"
      onChange={(event) => {
        pickFile(event.target.files?.[0]);
        // allow choosing the same file again later
        event.target.value = "";
      }}
      data-testid="add-inspiration-file-input"
      tabIndex={-1}
      aria-hidden="true"
    />
  );

  if (pictureUrl) {
    return (
      <div className="addInspiration__panel addInspiration__preview">
        {fileInput}
        <div className="addInspiration__previewFrame">
          <img
            src={pictureUrl}
            alt={t("addInspiration.pictureAlt")}
            className="addInspiration__previewImage"
          />
          {isUploading && (
            <div
              className="addInspiration__uploading"
              data-testid="add-inspiration-uploading"
            >
              <Spin size="large" />
            </div>
          )}
        </div>
        <div className="addInspiration__previewActions">
          <button
            type="button"
            className="addInspiration__button addInspiration__button--secondary"
            onClick={openFilePicker}
          >
            {t("addInspiration.replacePicture")}
          </button>
          <button
            type="button"
            className="addInspiration__textButton"
            onClick={onRemove}
          >
            {t("addInspiration.remove")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`addInspiration__dropzone${
        isDragging ? " addInspiration__dropzone--dragging" : ""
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
      data-testid="add-inspiration-dropzone"
    >
      {fileInput}
      <div className="addInspiration__dropzoneIcon">
        {isDragging ? <FileAddOutlined /> : <PictureOutlined />}
      </div>
      <h2 className="addInspiration__dropzoneTitle">
        {t("addInspiration.addPicture")}
      </h2>
      <p className="addInspiration__dropzoneText">
        {t("addInspiration.chooseOrDrag")}
      </p>
      <button
        type="button"
        className="addInspiration__button addInspiration__button--primary"
        onClick={openFilePicker}
      >
        {t("addInspiration.choosePicture")}
      </button>
      <p className="addInspiration__dropzoneHint">
        {t("addInspiration.pictureFormats")}
      </p>
    </div>
  );
};
