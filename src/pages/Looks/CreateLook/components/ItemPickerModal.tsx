import React, { useEffect, useMemo, useState } from "react";
import { Input, Modal, Spin } from "antd";
import { CheckOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Item } from "@type/itemTypes";
import { ItemImage } from "./ItemImage";

import "../CreateLook.less";

interface ItemPickerModalProps {
  open: boolean;
  items: Item[];
  isLoading: boolean;
  selectedIds: number[];
  getItemSubtitle: (item: Item) => string;
  onConfirm: (ids: number[]) => void;
  onClose: () => void;
  /** Title of the modal (default: pickerTitle) */
  title?: string;
  /** Text shown when there are no items at all (default: noItemsInWardrobe) */
  emptyText?: string;
  /** Placeholder of the search (default: searchItems) */
  searchPlaceholder?: string;
}

export const ItemPickerModal: React.FC<ItemPickerModalProps> = ({
  open,
  items,
  isLoading,
  selectedIds,
  getItemSubtitle,
  onConfirm,
  onClose,
  title,
  emptyText,
  searchPlaceholder,
}) => {
  const { t } = useTranslation();
  const [draftIds, setDraftIds] = useState<number[]>(selectedIds);
  const [query, setQuery] = useState<string>("");

  // Start from the current selection each time the picker opens
  useEffect(() => {
    if (open) {
      setDraftIds(selectedIds);
      setQuery("");
    }
  }, [open]);

  const visibleItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter((item) =>
      [item.title, item.brand, getItemSubtitle(item)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized)),
    );
  }, [items, query, getItemSubtitle]);

  const toggle = (id: number) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
    );
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={title ?? t("createLook.pickerTitle")}
      width={760}
      centered
      className="createLookPicker"
      footer={
        <div className="createLookPicker__footer">
          <span className="createLookPicker__count">
            {t("createLook.itemsSelected", { count: draftIds.length })}
          </span>
          <div className="createLookPicker__actions">
            <button
              type="button"
              className="createLook__button createLook__button--secondary"
              onClick={onClose}
            >
              {t("main.cancel")}
            </button>
            <button
              type="button"
              className="createLook__button createLook__button--primary"
              onClick={() => onConfirm(draftIds)}
              data-testid="create-look-picker-confirm"
            >
              {t("createLook.done")}
            </button>
          </div>
        </div>
      }
    >
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder={searchPlaceholder ?? t("createLook.searchItems")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="createLookPicker__search"
      />
      {isLoading ? (
        <div className="createLookPicker__state">
          <Spin size="large" />
        </div>
      ) : items.length === 0 ? (
        <div className="createLookPicker__state">
          {emptyText ?? t("createLook.noItemsInWardrobe")}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="createLookPicker__state">
          {t("createLook.noItemsMatch")}
        </div>
      ) : (
        <div className="createLookPicker__grid">
          {visibleItems.map((item) => {
            const id = Number(item.id);
            const isSelected = draftIds.includes(id);
            return (
              <button
                key={item.id}
                type="button"
                className={`createLookPicker__card${
                  isSelected ? " createLookPicker__card--selected" : ""
                }`}
                onClick={() => toggle(id)}
                aria-pressed={isSelected}
                data-testid={`create-look-picker-item-${item.id}`}
              >
                <ItemImage
                  item={item}
                  size="t"
                  className="createLookPicker__image"
                />
                <span className="createLookPicker__check" aria-hidden="true">
                  {isSelected && <CheckOutlined />}
                </span>
                <span className="createLookPicker__title">{item.title}</span>
                <span className="createLookPicker__meta">
                  {getItemSubtitle(item)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
};
