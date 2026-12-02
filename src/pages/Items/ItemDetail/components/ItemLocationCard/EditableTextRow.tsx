import React, { useEffect, useState } from "react";
import { Button, Input } from "antd";
import { useTranslation } from "react-i18next";

import { DetailRow } from "../DetailCard/DetailCard";

interface EditableTextRowProps {
  icon: React.ReactNode;
  label: string;
  value: string | null | undefined;
  addLabel: string;
  placeholder: string;
  multiline?: boolean;
  disabled?: boolean;
  /** Custom rendering of the (non-empty) value, e.g. as a link */
  renderValue?: (value: string) => React.ReactNode;
  /** Show the value on one line, truncated with an ellipsis */
  singleLine?: boolean;
  onSave: (value: string) => Promise<boolean>;
}

/** Row showing a text value, editable in place */
export const EditableTextRow: React.FC<EditableTextRowProps> = ({
  icon,
  label,
  value,
  addLabel,
  placeholder,
  multiline = false,
  disabled = false,
  renderValue,
  singleLine = false,
  onSave,
}) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isEditing) setDraft(value ?? "");
  }, [value, isEditing]);

  const cancel = () => {
    setDraft(value ?? "");
    setIsEditing(false);
  };

  const save = async () => {
    const trimmed = draft.trim();
    if (trimmed === (value ?? "").trim()) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    const saved = await onSave(trimmed);
    setIsSaving(false);
    if (saved) setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") cancel();
    if (e.key === "Enter" && (!multiline || e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    }
  };

  if (isEditing) {
    const inputProps = {
      autoFocus: true,
      value: draft,
      placeholder,
      "aria-label": label,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => setDraft(e.target.value),
      onKeyDown: handleKeyDown,
    };
    return (
      <DetailRow icon={icon} label={label} className="detailRow--editing">
        <div className="editableTextRow__editor">
          {multiline ? (
            <Input.TextArea
              {...inputProps}
              autoSize={{ minRows: 2, maxRows: 6 }}
            />
          ) : (
            <Input {...inputProps} />
          )}
          <div className="editableTextRow__buttons">
            <Button size="small" onClick={cancel}>
              {t("itemDetail.cancel")}
            </Button>
            <Button
              size="small"
              type="primary"
              loading={isSaving}
              onClick={save}
              className="editableTextRow__save"
            >
              {t("itemDetail.save")}
            </Button>
          </div>
        </div>
      </DetailRow>
    );
  }

  return (
    <DetailRow
      icon={icon}
      label={label}
      className={value ? "detailRow--hasValue" : undefined}
    >
      {value ? (
        <div className="editableTextRow__display">
          <span
            className={`editableTextRow__text ${
              singleLine ? "editableTextRow__text--singleLine" : ""
            }`.trim()}
          >
            {renderValue ? renderValue(value) : value}
          </span>
          {!disabled && (
            <button
              type="button"
              className="detailLink"
              onClick={() => setIsEditing(true)}
            >
              {t("itemDetail.edit")}
            </button>
          )}
        </div>
      ) : disabled ? (
        <span className="editableTextRow__empty">—</span>
      ) : (
        <button
          type="button"
          className="detailLink"
          onClick={() => setIsEditing(true)}
        >
          {addLabel}
        </button>
      )}
    </DetailRow>
  );
};
