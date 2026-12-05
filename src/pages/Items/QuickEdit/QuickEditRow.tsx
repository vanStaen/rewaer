import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Input, Select } from "antd";
import {
  CheckCircleFilled,
  FileImageOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { Item, ItemInput } from "@type/itemTypes";
import { getItemPath } from "@helpers/routes";
import { useMediaUrl } from "@hooks/useMediaUrl";
import {
  Language,
  colorOptions,
  getCategoryData,
  patternOptions,
  toSelectOptions,
} from "../ItemDetail/helpers/itemLabels";
import {
  CORE_FIELD_LABEL_KEYS,
  CoreField,
  getMissingInfo,
} from "../helpers/getMissingInfo";

type SaveStatus = "idle" | "saving" | "saved";

export interface QuickEditRowProps {
  item: Item;
  language: Language;
  gender?: number | null;
  /** Persists the changes, resolves to `true` once saved */
  onSave: (item: Item, changes: ItemInput) => Promise<boolean>;
}

/** Thumbnail of the item, only loaded once the row gets close to the viewport */
const QuickEditThumbnail: React.FC<{ item: Item }> = ({ item }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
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

  return (
    <div ref={ref} className="quickEditRow__thumb">
      {url ? (
        <img src={url} alt={item.title} draggable={false} />
      ) : (
        !isLoading && error && <FileImageOutlined />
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
  ({ item, language, gender, onSave }) => {
    const { t } = useTranslation();
    const [status, setStatus] = useState<SaveStatus>("idle");
    const pendingSaves = useRef(0);
    const savedTimeout = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => () => clearTimeout(savedTimeout.current), []);

    const missing = getMissingInfo(item);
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

    const label = (field: CoreField) => t(CORE_FIELD_LABEL_KEYS[field]);

    const fieldClassName = (field: CoreField) =>
      `quickEditRow__field ${
        missing.includes(field) ? "quickEditRow__field--missing" : ""
      }`.trim();

    const renderField = (field: CoreField, control: React.ReactNode) => (
      <div className={fieldClassName(field)} data-testid={`field-${field}`}>
        <span className="quickEditRow__label">{label(field)}</span>
        {control}
      </div>
    );

    return (
      <li
        className={`quickEditRow ${isComplete ? "quickEditRow--complete" : ""}`.trim()}
        data-testid={`quick-edit-row-${item.id}`}
      >
        <Link
          to={getItemPath(item.id)}
          className="quickEditRow__item"
          aria-label={t("quickEdit.openItem", { title: item.title })}
        >
          <QuickEditThumbnail item={item} />
          <div className="quickEditRow__summary">
            <span
              className={`quickEditRow__title ${item.active ? "" : "striked"}`.trim()}
              title={item.title}
            >
              {item.title}
            </span>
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
        </Link>

        <div className="quickEditRow__fields">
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
        </div>
      </li>
    );
  },
);
