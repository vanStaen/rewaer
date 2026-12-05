import React, { useState } from "react";
import { UploadOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

export interface QuickEditReuploadProps {
  /** Title of the item or look, used to label the file input */
  title: string;
  /** Called with the picture picked in the file picker or dropped on the tile */
  onFile: (file: File) => void;
}

const hasFiles = (event: React.DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes("Files");

/**
 * Tile replacing a picture that cannot be loaded: a click opens the file
 * picker, and a picture can also be dropped on it.
 */
export const QuickEditReupload: React.FC<QuickEditReuploadProps> = ({
  title,
  onFile,
}) => {
  const { t } = useTranslation();
  const [isDragOver, setIsDragOver] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allows picking the same file again after a failed upload
    event.target.value = "";
    if (file) onFile(file);
  };

  const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setIsDragOver(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLLabelElement>) => {
    // Moving over a child of the tile is not leaving it
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDragOver(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const file = Array.from(event.dataTransfer?.files ?? []).find((f) =>
      f.type.startsWith("image/"),
    );
    if (file) onFile(file);
  };

  return (
    <label
      className={`quickEditRow__reupload ${
        isDragOver ? "quickEditRow__reupload--dragOver" : ""
      }`.trim()}
      title={t("quickEdit.pictureNotFound")}
      data-testid="quick-edit-reupload-dropzone"
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept="image/*"
        className="quickEditRow__fileInput"
        aria-label={t("quickEdit.reuploadPicture", { title })}
        data-testid="quick-edit-reupload"
        onChange={handleChange}
      />
      <UploadOutlined className="quickEditRow__reuploadIcon" />
      <span className="quickEditRow__reuploadText">
        {t("quickEdit.reupload")}
      </span>
    </label>
  );
};
