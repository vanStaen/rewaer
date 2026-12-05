import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Input, Select, notification } from "antd";
import {
  CheckCircleFilled,
  LoadingOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { Item, ItemInput } from "@type/itemTypes";
import { getItemPath } from "@helpers/routes";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { normalizeLink } from "@helpers/normalizeLink";
import { notifyError } from "@helpers/notifyError";
import { postPicture } from "@helpers/picture/postPicture";
import {
  Language,
  colorOptions,
  getCategoryData,
  patternOptions,
  toSelectOptions,
} from "../ItemDetail/helpers/itemLabels";
import {
  CORE_FIELDS,
  ExtraField,
  FIELD_LABEL_KEYS,
  InfoField,
  getMissingInfo,
} from "../helpers/getMissingInfo";
import { useGridColumnCount } from "./useGridColumnCount";

type SaveStatus = "idle" | "saving" | "saved";

export interface QuickEditRowProps {
  item: Item;
  language: Language;
  gender?: number | null;
  /** Extra fields maintained on top of the core fields */
  extraFields?: readonly ExtraField[];
  /** Persists the changes, resolves to `true` once saved */
  onSave: (item: Item, changes: ItemInput) => Promise<boolean>;
}

interface QuickEditThumbnailProps {
  item: Item;
  /** Saves the uploaded picture on the item, resolves to `true` once saved */
  onPictureChange: (mediaId: string) => Promise<boolean>;
}

/**
 * Thumbnail of the item, only loaded once the row gets close to the viewport.
 * When the picture is missing or cannot be loaded, it offers to upload a new
 * one right away.
 */
const QuickEditThumbnail: React.FC<QuickEditThumbnailProps> = ({
  item,
  onPictureChange,
}) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [url, isLoading, error] = useMediaUrl(
    isVisible ? item.mediaId : null,
    "items",
    "t",
  );

  useEffect(() => {
    const current = ref.current;
    if (!current || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(current);
    return () => observer.disconnect();
  }, []);

  const uploadPicture = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allows picking the same file again after a failed upload
    event.target.value = "";
    if (!file) return;
    setIsUploading(true);
    try {
      const response = await postPicture(file, "items");
      if (!response?.path) {
        throw new Error(response?.error ?? t("main.uploadFail"));
      }
      if (await onPictureChange(response.path)) {
        notification.success({
          message: t("quickEdit.pictureUpdated"),
          placement: "bottomRight",
        });
      }
    } catch (e) {
      console.error(e);
      notifyError(e, t("main.uploadFail"));
    }
    setIsUploading(false);
  };

  const hasPictureError =
    isVisible && !isLoading && !url && (!!error || !item.mediaId);

  if (hasPictureError || isUploading) {
    return (
      <div ref={ref} className="quickEditRow__thumb quickEditRow__thumb--error">
        {isUploading ? (
          <LoadingOutlined aria-label={t("main.uploading")} />
        ) : (
          <label
            className="quickEditRow__reupload"
            title={t("quickEdit.pictureNotFound")}
          >
            <input
              type="file"
              accept="image/*"
              className="quickEditRow__fileInput"
              aria-label={t("quickEdit.reuploadPicture", { title: item.title })}
              data-testid="quick-edit-reupload"
              onChange={uploadPicture}
            />
            <UploadOutlined className="quickEditRow__reuploadIcon" />
            <span className="quickEditRow__reuploadText">
              {t("quickEdit.reupload")}
            </span>
          </label>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className="quickEditRow__thumb">
      {url && (
        <Link to={getItemPath(item.id)} tabIndex={-1} aria-hidden="true">
          <img src={url} alt="" draggable={false} />
        </Link>
      )}
    </div>
  );
};

interface TextFieldProps {
  value: string | null;
  placeholder: string;
  maxLength: number;
  ariaLabel: string;
  onCommit: (value: string) => Promise<boolean>;
}

/** Text input saved when leaving the field or pressing Enter */
const TextField: React.FC<TextFieldProps> = ({
  value,
  placeholder,
  maxLength,
  ariaLabel,
  onCommit,
}) => {
  const [draft, setDraft] = useState(value ?? "");

  // Follow the saved value (e.g. reverted after an error)
  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  const commit = async () => {
    const trimmed = draft.trim();
    if (trimmed === (value ?? "").trim()) {
      setDraft(value ?? "");
      return;
    }
    const saved = await onCommit(trimmed);
    if (!saved) setDraft(value ?? "");
  };

  return (
    <Input
      value={draft}
      placeholder={placeholder}
      maxLength={maxLength}
      aria-label={ariaLabel}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onPressEnter={(e) => (e.target as HTMLInputElement).blur()}
    />
  );
};

export const QuickEditRow: React.FC<QuickEditRowProps> = observer(
  ({ item, language, gender, extraFields = [], onSave }) => {
    const { t } = useTranslation();
    const [status, setStatus] = useState<SaveStatus>("idle");
    const pendingSaves = useRef(0);
    const savedTimeout = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => () => clearTimeout(savedTimeout.current), []);

    const missing = getMissingInfo(item, extraFields);
    const fieldsRef = useRef<HTMLDivElement>(null);
    const columnCount = useGridColumnCount(fieldsRef);
    // Notes are the last field: they start where the previous fields end and
    // take the rest of that row
    const notesIndex = CORE_FIELDS.length + extraFields.length - 1;
    const notesStyle: React.CSSProperties = {
      gridColumn: `${(notesIndex % columnCount) + 1} / -1`,
    };
    const isComplete = missing.length === 0;

    const save = async (changes: ItemInput): Promise<boolean> => {
      clearTimeout(savedTimeout.current);
      pendingSaves.current += 1;
      setStatus("saving");
      const saved = await onSave(item, changes);
      pendingSaves.current -= 1;
      if (pendingSaves.current === 0) {
        setStatus(saved ? "saved" : "idle");
        if (saved) {
          savedTimeout.current = setTimeout(() => setStatus("idle"), 2000);
        }
      }
      return saved;
    };

    const label = (field: InfoField) => t(FIELD_LABEL_KEYS[field]);

    const saveLink = async (value: string): Promise<boolean> => {
      if (!value) return save({ link: "" });
      const link = normalizeLink(value);
      if (!link) {
        notification.error({
          message: t("itemDetail.linkInvalid"),
          placement: "bottomRight",
        });
        return false;
      }
      return save({ link });
    };

    const renderExtraField = (field: ExtraField) => {
      switch (field) {
        case "material":
          return renderField(
            field,
            <TextField
              value={item.material ?? null}
              placeholder={t("itemDetail.materialPlaceholder")}
              ariaLabel={label(field)}
              maxLength={100}
              onCommit={(material) => save({ material })}
            />,
          );
        case "link":
          return renderField(
            field,
            <TextField
              value={item.link ?? null}
              placeholder={t("itemDetail.linkPlaceholder")}
              ariaLabel={label(field)}
              maxLength={2000}
              onCommit={saveLink}
            />,
          );
        case "location":
          return renderField(
            field,
            <TextField
              value={item.location ?? null}
              placeholder={t("itemDetail.locationPlaceholder")}
              ariaLabel={label(field)}
              maxLength={200}
              onCommit={(location) => save({ location })}
            />,
          );
        case "notes":
          return renderField(
            field,
            <TextField
              value={item.notes ?? null}
              placeholder={t("itemDetail.notesPlaceholder")}
              ariaLabel={label(field)}
              maxLength={2000}
              onCommit={(notes) => save({ notes })}
            />,
          );
        default:
          return null;
      }
    };

    const fieldClassName = (field: InfoField) =>
      [
        "quickEditRow__field",
        `quickEditRow__field--${field}`,
        missing.includes(field) && "quickEditRow__field--missing",
      ]
        .filter(Boolean)
        .join(" ");

    const renderField = (field: InfoField, control: React.ReactNode) => (
      <div
        key={field}
        className={fieldClassName(field)}
        style={field === "notes" ? notesStyle : undefined}
        data-testid={`field-${field}`}
      >
        <span className="quickEditRow__label">{label(field)}</span>
        {control}
      </div>
    );

    return (
      <li
        className={`quickEditRow ${isComplete ? "quickEditRow--complete" : ""}`.trim()}
        data-testid={`quick-edit-row-${item.id}`}
      >
        <div className="quickEditRow__item">
          <QuickEditThumbnail
            item={item}
            onPictureChange={(mediaId) => save({ mediaId })}
          />
          <div className="quickEditRow__summary">
            <Link
              to={getItemPath(item.id)}
              className={`quickEditRow__title ${item.active ? "" : "striked"}`.trim()}
              title={item.title}
              aria-label={t("quickEdit.openItem", { title: item.title })}
            >
              {item.title}
            </Link>
            <span className="quickEditRow__status" aria-live="polite">
              {status === "saving" ? (
                <>
                  <LoadingOutlined /> {t("quickEdit.saving")}
                </>
              ) : isComplete ? (
                <span className="quickEditRow__complete">
                  <CheckCircleFilled /> {t("quickEdit.complete")}
                </span>
              ) : status === "saved" ? (
                <span className="quickEditRow__complete">
                  <CheckCircleFilled /> {t("quickEdit.saved")}
                </span>
              ) : (
                <span className="quickEditRow__missing">
                  {`${t("items.missing")}: ${missing.map(label).join(", ")}`}
                </span>
              )}
            </span>
          </div>
        </div>

        <div ref={fieldsRef} className="quickEditRow__fields">
          {renderField(
            "category",
            <Select
              value={item.category || undefined}
              placeholder={t("quickEdit.selectCategory")}
              aria-label={label("category")}
              allowClear
              showSearch
              optionFilterProp="label"
              popupMatchSelectWidth={false}
              options={toSelectOptions(getCategoryData(gender), language)}
              onChange={(value?: string) => save({ category: value ?? "" })}
            />,
          )}
          {renderField(
            "brand",
            <TextField
              value={item.brand}
              placeholder={t("quickEdit.addBrand")}
              ariaLabel={label("brand")}
              maxLength={100}
              onCommit={(brand) => save({ brand })}
            />,
          )}
          {renderField(
            "size",
            <TextField
              value={item.size}
              placeholder={t("quickEdit.addSize")}
              ariaLabel={label("size")}
              maxLength={20}
              onCommit={(size) => save({ size })}
            />,
          )}
          {renderField(
            "colors",
            <Select
              mode="multiple"
              value={item.colors ?? []}
              placeholder={t("quickEdit.selectColors")}
              aria-label={label("colors")}
              allowClear
              maxTagCount="responsive"
              optionFilterProp="label"
              popupMatchSelectWidth={false}
              options={colorOptions(language)}
              onChange={(colors: string[]) => save({ colors })}
            />,
          )}
          {renderField(
            "pattern",
            <Select
              value={item.pattern || undefined}
              placeholder={t("quickEdit.selectPattern")}
              aria-label={label("pattern")}
              allowClear
              popupMatchSelectWidth={false}
              options={patternOptions(language)}
              onChange={(value?: string) => save({ pattern: value ?? "" })}
            />,
          )}
          {extraFields.map(renderExtraField)}
        </div>
      </li>
    );
  },
);
