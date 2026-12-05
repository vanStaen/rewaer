import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Select, notification } from "antd";
import {
  CheckCircleFilled,
  LoadingOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { Look, LookInput } from "@type/lookTypes";
import { getLookPath } from "@helpers/routes";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { notifyError } from "@helpers/notifyError";
import { postPicture } from "@helpers/picture/postPicture";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  lookCategoryOptions,
  seasonOptions,
} from "../LookDetail/helpers/lookLabels";
import {
  LOOK_FIELD_LABEL_KEYS,
  LookField,
  getLookMissingInfo,
} from "../helpers/getLookMissingInfo";

type SaveStatus = "idle" | "saving" | "saved";

export interface LookQuickEditRowProps {
  look: Look;
  language: Language;
  /** Persists the changes, resolves to `true` once saved */
  onSave: (look: Look, changes: LookInput) => Promise<boolean>;
}

interface LookQuickEditThumbnailProps {
  look: Look;
  /** Saves the uploaded photo on the look, resolves to `true` once saved */
  onPictureChange: (mediaId: string) => Promise<boolean>;
}

/**
 * Thumbnail of the look, only loaded once the row gets close to the viewport:
 * its photo, or the first of its items for looks created without photo.
 * When the photo of the look cannot be loaded, it offers to upload a new one
 * right away.
 */
const LookQuickEditThumbnail: React.FC<LookQuickEditThumbnailProps> = ({
  look,
  onPictureChange,
}) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const hasPhoto = !!look.mediaId;
  const mediaId = hasPhoto ? look.mediaId : (look.itemMediaIds?.[0] ?? null);
  const [url, isLoading, error] = useMediaUrl(
    isVisible ? mediaId : null,
    hasPhoto ? "looks" : "items",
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
      const response = await postPicture(file, "looks");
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

  // Only the photo of the look can be replaced here: the pictures of the items
  // are replaced on the quick edit page of the items
  const hasPictureError =
    hasPhoto && isVisible && !isLoading && !url && !!error;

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
              aria-label={t("quickEdit.reuploadPicture", { title: look.title })}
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
        <Link to={getLookPath(look.id)} tabIndex={-1} aria-hidden="true">
          <img src={url} alt="" draggable={false} />
        </Link>
      )}
    </div>
  );
};

export const LookQuickEditRow: React.FC<LookQuickEditRowProps> = observer(
  ({ look, language, onSave }) => {
    const { t } = useTranslation();
    const [status, setStatus] = useState<SaveStatus>("idle");
    const pendingSaves = useRef(0);
    const savedTimeout = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => () => clearTimeout(savedTimeout.current), []);

    const missing = getLookMissingInfo(look);
    const isComplete = missing.length === 0;

    const save = async (changes: LookInput): Promise<boolean> => {
      clearTimeout(savedTimeout.current);
      pendingSaves.current += 1;
      setStatus("saving");
      const saved = await onSave(look, changes);
      pendingSaves.current -= 1;
      if (pendingSaves.current === 0) {
        setStatus(saved ? "saved" : "idle");
        if (saved) {
          savedTimeout.current = setTimeout(() => setStatus("idle"), 2000);
        }
      }
      return saved;
    };

    const label = (field: LookField) => t(LOOK_FIELD_LABEL_KEYS[field]);

    const renderField = (field: LookField, control: React.ReactNode) => (
      <div
        key={field}
        className={[
          "quickEditRow__field",
          `quickEditRow__field--${field}`,
          missing.includes(field) && "quickEditRow__field--missing",
        ]
          .filter(Boolean)
          .join(" ")}
        data-testid={`field-${field}`}
      >
        <span className="quickEditRow__label">{label(field)}</span>
        {control}
      </div>
    );

    return (
      <li
        className={`quickEditRow ${isComplete ? "quickEditRow--complete" : ""}`.trim()}
        data-testid={`quick-edit-row-${look.id}`}
      >
        <div className="quickEditRow__item">
          <LookQuickEditThumbnail
            look={look}
            onPictureChange={(mediaId) => save({ mediaId })}
          />
          <div className="quickEditRow__summary">
            <Link
              to={getLookPath(look.id)}
              className={`quickEditRow__title ${look.active ? "" : "striked"}`.trim()}
              title={look.title}
              aria-label={t("quickEdit.openItem", { title: look.title })}
            >
              {look.title}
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
                  {`${t("looks.missing")}: ${missing.map(label).join(", ")}`}
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="quickEditRow__fields">
          {renderField(
            "category",
            <Select
              value={look.category || undefined}
              placeholder={t("quickEdit.selectCategory")}
              aria-label={label("category")}
              allowClear
              showSearch
              optionFilterProp="label"
              popupMatchSelectWidth={false}
              options={lookCategoryOptions(language)}
              onChange={(value?: string) => save({ category: value ?? null })}
            />,
          )}
          {renderField(
            "season",
            <Select
              value={look.season || undefined}
              placeholder={t("lookQuickEdit.selectSeason")}
              aria-label={label("season")}
              allowClear
              popupMatchSelectWidth={false}
              options={seasonOptions(language)}
              onChange={(value?: string) => save({ season: value ?? null })}
            />,
          )}
        </div>
      </li>
    );
  },
);
