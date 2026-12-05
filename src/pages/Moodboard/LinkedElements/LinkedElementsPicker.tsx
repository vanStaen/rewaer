import React, { useEffect, useMemo, useState } from "react";
import { Button, Input, Modal, Segmented, Spin } from "antd";
import { CheckOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import {
  LinkedItem,
  LinkedLook,
  LinkedSelection,
} from "@type/inspirationTypes";
import { LinkedElementThumb, LinkedKind } from "./LinkedElementThumb";

import "./LinkedElements.less";

interface LinkedElementsPickerProps {
  open: boolean;
  title: string;
  items: LinkedItem[];
  /** Without looks, only items can be picked */
  looks?: LinkedLook[];
  isLoading?: boolean;
  selection: LinkedSelection;
  /** Subtitle of an item card (brand, category…) */
  getItemSubtitle?: (item: LinkedItem) => string;
  onConfirm: (selection: LinkedSelection) => void;
  onClose: () => void;
}

const toggleId = (ids: number[], id: number) =>
  ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];

/** Modal to pick the items (and looks) an inspiration is linked to */
export const LinkedElementsPicker: React.FC<LinkedElementsPickerProps> = ({
  open,
  title,
  items,
  looks,
  isLoading = false,
  selection,
  getItemSubtitle,
  onConfirm,
  onClose,
}) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<LinkedSelection>(selection);
  const [kind, setKind] = useState<LinkedKind>("item");
  const [query, setQuery] = useState<string>("");
  const withLooks = looks !== undefined;

  // Start from the current selection each time the picker opens
  useEffect(() => {
    if (open) {
      setDraft(selection);
      setQuery("");
      setKind("item");
    }
  }, [open]);

  const elements: (LinkedItem | LinkedLook)[] =
    kind === "item" ? items : (looks ?? []);
  const subtitle = (element: LinkedItem | LinkedLook) =>
    kind === "item" && getItemSubtitle ? getItemSubtitle(element) : "";

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return elements;
    return elements.filter((element) =>
      [element.title, subtitle(element)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized)),
    );
  }, [elements, query, kind]);

  const selectedIds = kind === "item" ? draft.items : draft.looks;
  const count = draft.items.length + (withLooks ? draft.looks.length : 0);

  const toggle = (id: number) =>
    setDraft((prev) =>
      kind === "item"
        ? { ...prev, items: toggleId(prev.items, id) }
        : { ...prev, looks: toggleId(prev.looks, id) },
    );

  const renderGrid = () => {
    if (isLoading) {
      return (
        <div className="linkedPicker__state">
          <Spin size="large" />
        </div>
      );
    }
    if (elements.length === 0) {
      return (
        <div className="linkedPicker__state">
          {kind === "item"
            ? t("inspirationLinks.noItems")
            : t("inspirationLinks.noLooks")}
        </div>
      );
    }
    if (visible.length === 0) {
      return (
        <div className="linkedPicker__state">
          {t("inspirationLinks.noMatch")}
        </div>
      );
    }
    return (
      <div className="linkedPicker__grid">
        {visible.map((element) => {
          const id = Number(element.id);
          const isSelected = selectedIds.includes(id);
          const meta = subtitle(element);
          return (
            <button
              key={element.id}
              type="button"
              className={`linkedPicker__card${
                isSelected ? " linkedPicker__card--selected" : ""
              }`}
              onClick={() => toggle(id)}
              aria-pressed={isSelected}
              data-testid={`linked-picker-${kind}-${element.id}`}
            >
              <LinkedElementThumb
                kind={kind}
                element={element}
                className="linkedPicker__image"
              />
              <span className="linkedPicker__check" aria-hidden="true">
                {isSelected && <CheckOutlined />}
              </span>
              <span className="linkedPicker__title">
                {element.title || t("inspirationLinks.untitled")}
              </span>
              {meta && <span className="linkedPicker__meta">{meta}</span>}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={title}
      width={760}
      centered
      // Over the inspiration viewer
      zIndex={1050}
      className="linkedPicker"
      footer={
        <div className="linkedPicker__footer">
          <span className="linkedPicker__count">
            {t("inspirationLinks.selected", { count })}
          </span>
          <div className="linkedPicker__actions">
            <Button onClick={onClose}>{t("main.cancel")}</Button>
            <Button
              type="primary"
              onClick={() => onConfirm(draft)}
              data-testid="linked-picker-confirm"
            >
              {t("inspirationLinks.done")}
            </Button>
          </div>
        </div>
      }
    >
      {withLooks && (
        <Segmented<LinkedKind>
          className="linkedPicker__tabs"
          value={kind}
          onChange={(value) => {
            setKind(value);
            setQuery("");
          }}
          options={[
            {
              value: "item",
              label: `${t("inspirationLinks.items")} (${draft.items.length})`,
            },
            {
              value: "look",
              label: `${t("inspirationLinks.looks")} (${draft.looks.length})`,
            },
          ]}
        />
      )}
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder={
          kind === "item"
            ? t("inspirationLinks.searchItems")
            : t("inspirationLinks.searchLooks")
        }
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="linkedPicker__search"
      />
      {renderGrid()}
    </Modal>
  );
};
