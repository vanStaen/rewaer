import React from "react";
import { useTranslation } from "react-i18next";

import { itemsStore } from "../../../pages/Items/itemsStore";
import { userStore } from "../../../stores/userStore/userStore";
import { StringElement } from "../../FormElement/StringElement";
import { DropDownElement } from "../../FormElement/DropDownElement";
import {
  itemCategoryMen,
  itemCategoryWomen,
  itemCategoryNB,
} from "../../../lib/data/categories";
import { colors } from "../../../lib/data/colors";
import { pattern } from "../../../lib/data/pattern";
import { ItemInput } from "../../../types/itemTypes";
import { normalizeLink } from "../../../helpers/normalizeLink";

import "./ItemForm.less";

// TODO: Add private flag

export const ItemForm = ({
  setItemInput,
  itemInput,
}: {
  setItemInput: React.Dispatch<React.SetStateAction<ItemInput>>;
  itemInput: ItemInput;
}) => {
  const { t } = useTranslation();
  const displayItem = itemsStore.selectedItem ||
    itemInput || {
      id: 0,
      title: "",
      brand: "",
      category: null,
      colors: [],
      pattern: null,
      size: null,
      material: null,
      link: null,
      active: false,
    };

  const handleItemInputChange = (value: any, element: string) => {
    setItemInput((prev: any) => ({
      ...prev,
      [element]: value,
    }));
  };

  return (
    <div className="itemform__container">
      <StringElement
        element="title"
        title="title"
        value={displayItem.title || ""}
        handleChange={handleItemInputChange}
      />
      <DropDownElement
        title="category"
        element="category"
        data={
          userStore.gender === 1
            ? itemCategoryMen
            : userStore.gender === 2
              ? itemCategoryWomen
              : itemCategoryNB
        }
        value={displayItem.category}
        handleChange={handleItemInputChange}
        multiSelect={false}
      />
      <StringElement
        element="brand"
        title="brand"
        value={displayItem.brand || ""}
        handleChange={handleItemInputChange}
      />
      <DropDownElement
        title="color"
        element="colors"
        data={colors}
        value={displayItem.colors && displayItem.colors}
        handleChange={handleItemInputChange}
        multiSelect={true}
      />
      <DropDownElement
        title="pattern"
        element="pattern"
        data={pattern}
        value={displayItem.pattern}
        handleChange={handleItemInputChange}
        multiSelect={false}
      />
      <StringElement
        element="material"
        title={t("items.material")}
        value={displayItem.material || ""}
        handleChange={handleItemInputChange}
        placeholder={t("itemDetail.materialPlaceholder")}
        raw
      />
      <StringElement
        element="size"
        title="size"
        value={displayItem.size || ""}
        handleChange={handleItemInputChange}
      />
      <StringElement
        element="link"
        title={t("items.link")}
        value={displayItem.link || ""}
        handleChange={handleItemInputChange}
        placeholder={t("items.linkPlaceholder")}
        raw
      />
      {displayItem.link && !normalizeLink(displayItem.link) && (
        <div className="itemform__error">{t("items.linkInvalid")}</div>
      )}
    </div>
  );
};
