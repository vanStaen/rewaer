import React, { useState } from "react";
import { CloseOutlined, PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import {
  LinkedItem,
  LinkedLook,
  LinkedSelection,
} from "@type/inspirationTypes";
import { LinkedElementThumb, LinkedKind } from "./LinkedElementThumb";
import { LinkedElementsPicker } from "./LinkedElementsPicker";

import "./LinkedElements.less";

interface LinkedElementsFieldProps {
  /** Text of the button opening the picker */
  buttonLabel: string;
  pickerTitle: string;
  items: LinkedItem[];
  /** Without looks, only items can be linked */
  looks?: LinkedLook[];
  isLoading?: boolean;
  selection: LinkedSelection;
  onChange: (selection: LinkedSelection) => void;
  getItemSubtitle?: (item: LinkedItem) => string;
  /** The picker opens: time to load the items and looks */
  onOpen?: () => void;
  disabled?: boolean;
}

/**
 * The items (and looks) an inspiration being written is linked to: their
 * pictures, each can be removed, and a button to pick more.
 */
export const LinkedElementsField: React.FC<LinkedElementsFieldProps> = ({
  buttonLabel,
  pickerTitle,
  items,
  looks,
  isLoading,
  selection,
  onChange,
  getItemSubtitle,
  onOpen,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const find = <T extends LinkedItem | LinkedLook>(list: T[], id: number) =>
    list.find((element) => Number(element.id) === id);
  const selected: { kind: LinkedKind; element: LinkedItem | LinkedLook }[] = [
    ...selection.items
      .map((id) => find(items, id))
      .filter((element): element is LinkedItem => Boolean(element))
      .map((element) => ({ kind: "item" as const, element })),
    ...selection.looks
      .map((id) => find(looks ?? [], id))
      .filter((element): element is LinkedLook => Boolean(element))
      .map((element) => ({ kind: "look" as const, element })),
  ];

  const remove = (kind: LinkedKind, id: number) =>
    onChange(
      kind === "item"
        ? { ...selection, items: selection.items.filter((v) => v !== id) }
        : { ...selection, looks: selection.looks.filter((v) => v !== id) },
    );

  return (
    <div className="linkedElements linkedElements--field">
      {selected.length > 0 && (
        <ul
          className="linkedElements__list"
          data-testid="linked-elements-selected"
        >
          {selected.map(({ kind, element }) => (
            <li
              key={`${kind}-${element.id}`}
              className="linkedElements__entry"
              title={element.title ?? undefined}
            >
              <LinkedElementThumb kind={kind} element={element} />
              <button
                type="button"
                className="linkedElements__remove"
                onClick={() => remove(kind, Number(element.id))}
                aria-label={t("inspirationLinks.remove", {
                  title: element.title || t("inspirationLinks.untitled"),
                })}
                disabled={disabled}
              >
                <CloseOutlined />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="linkedElements__add"
        onClick={() => {
          onOpen?.();
          setIsOpen(true);
        }}
        disabled={disabled}
        data-testid="linked-elements-add"
      >
        <PlusOutlined aria-hidden="true" />
        <span>{buttonLabel}</span>
      </button>
      <LinkedElementsPicker
        open={isOpen}
        title={pickerTitle}
        items={items}
        looks={looks}
        isLoading={isLoading}
        selection={selection}
        getItemSubtitle={getItemSubtitle}
        onConfirm={(next) => {
          onChange(next);
          setIsOpen(false);
        }}
        onClose={() => setIsOpen(false)}
      />
    </div>
  );
};
