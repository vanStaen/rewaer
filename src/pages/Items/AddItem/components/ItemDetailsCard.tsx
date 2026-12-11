import React from "react";
import { Input, Select, Switch } from "antd";
import { LinkOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import {
  Language,
  colorOptions,
  getCategoryData,
  patternOptions,
  toSelectOptions,
} from "@pages/Items/ItemDetail/helpers/itemLabels";
import { SuggestInput } from "@components/SuggestInput/SuggestInput";
import { isInvalidItemLink } from "../helpers/getAddItemStatus";

export interface ItemDetails {
  title: string;
  category: string | null;
  brand: string;
  size: string;
  colors: string[];
  pattern: string | null;
  material: string;
  link: string;
  isPrivate: boolean;
}

/** Values the user already used, offered while typing in the text fields */
export interface ItemSuggestions {
  title: string[];
  brand: string[];
  size: string[];
  material: string[];
}

export const NO_ITEM_SUGGESTIONS: ItemSuggestions = {
  title: [],
  brand: [],
  size: [],
  material: [],
};

export const EMPTY_ITEM_DETAILS: ItemDetails = {
  title: "",
  category: null,
  brand: "",
  size: "",
  colors: [],
  pattern: null,
  material: "",
  link: "",
  isPrivate: false,
};

interface ItemDetailsCardProps {
  details: ItemDetails;
  language: Language;
  gender?: number | null;
  suggestions?: ItemSuggestions;
  onChange: (changes: Partial<ItemDetails>) => void;
}

export const ItemDetailsCard: React.FC<ItemDetailsCardProps> = ({
  details,
  language,
  gender,
  suggestions = NO_ITEM_SUGGESTIONS,
  onChange,
}) => {
  const { t } = useTranslation();
  const isLinkInvalid = isInvalidItemLink(details.link);

  return (
    <section className="addItem__card">
      <h2 className="addItem__cardTitle">{t("addItem.essentials")}</h2>
      <p className="addItem__cardText">{t("addItem.essentialsDesc")}</p>

      <div className="addItem__field">
        <label htmlFor="add-item-title" className="addItem__label">
          {t("itemDetail.title")}
          <span className="addItem__required" aria-hidden="true">
            *
          </span>
        </label>
        <SuggestInput
          id="add-item-title"
          maxLength={100}
          value={details.title}
          placeholder={t("addItem.titlePlaceholder")}
          aria-required="true"
          suggestions={suggestions.title}
          onChange={(value) => onChange({ title: value })}
          className="addItem__input"
        />
      </div>

      <div className="addItem__fieldRow">
        <div className="addItem__field">
          <label htmlFor="add-item-category" className="addItem__label">
            {t("itemDetail.category")}
            <span className="addItem__required" aria-hidden="true">
              *
            </span>
          </label>
          <Select
            id="add-item-category"
            size="large"
            allowClear
            showSearch
            optionFilterProp="label"
            aria-required="true"
            value={details.category ?? undefined}
            placeholder={t("addItem.selectCategory")}
            options={toSelectOptions(getCategoryData(gender), language)}
            onChange={(value) => onChange({ category: value ?? null })}
            className="addItem__select"
          />
        </div>
        <div className="addItem__field">
          <label htmlFor="add-item-brand" className="addItem__label">
            {t("itemDetail.brand")}
          </label>
          <SuggestInput
            id="add-item-brand"
            maxLength={100}
            value={details.brand}
            suggestions={suggestions.brand}
            onChange={(value) => onChange({ brand: value })}
            className="addItem__input"
          />
        </div>
      </div>

      <h2 className="addItem__cardTitle addItem__cardTitle--section">
        {t("addItem.moreDetails")}
      </h2>

      <div className="addItem__fieldRow">
        <div className="addItem__field">
          <label htmlFor="add-item-colors" className="addItem__label">
            {t("itemDetail.color")}
          </label>
          <Select
            id="add-item-colors"
            size="large"
            mode="multiple"
            // Stays on one line, like the other fields: extra colors show as "+N"
            maxTagCount="responsive"
            allowClear
            optionFilterProp="label"
            value={details.colors}
            placeholder={t("addItem.selectColors")}
            options={colorOptions(language)}
            onChange={(value) => onChange({ colors: value ?? [] })}
            className="addItem__select"
          />
        </div>
        <div className="addItem__field">
          <label htmlFor="add-item-pattern" className="addItem__label">
            {t("itemDetail.pattern")}
          </label>
          <Select
            id="add-item-pattern"
            size="large"
            allowClear
            showSearch
            optionFilterProp="label"
            value={details.pattern ?? undefined}
            placeholder={t("addItem.selectPattern")}
            options={patternOptions(language)}
            onChange={(value) => onChange({ pattern: value ?? null })}
            className="addItem__select"
          />
        </div>
      </div>

      <div className="addItem__fieldRow">
        <div className="addItem__field">
          <label htmlFor="add-item-size" className="addItem__label">
            {t("itemDetail.size")}
          </label>
          <SuggestInput
            id="add-item-size"
            maxLength={20}
            value={details.size}
            suggestions={suggestions.size}
            onChange={(value) => onChange({ size: value })}
            className="addItem__input"
          />
        </div>
        <div className="addItem__field">
          <label htmlFor="add-item-material" className="addItem__label">
            {t("itemDetail.material")}
          </label>
          <SuggestInput
            id="add-item-material"
            maxLength={100}
            value={details.material}
            placeholder={t("itemDetail.materialPlaceholder")}
            suggestions={suggestions.material}
            onChange={(value) => onChange({ material: value })}
            className="addItem__input"
          />
        </div>
      </div>

      <div className="addItem__field">
        <label htmlFor="add-item-link" className="addItem__label">
          {t("addItem.link")}
        </label>
        <Input
          id="add-item-link"
          size="large"
          type="url"
          inputMode="url"
          value={details.link}
          prefix={<LinkOutlined aria-hidden="true" />}
          placeholder={t("items.linkPlaceholder")}
          status={isLinkInvalid ? "error" : undefined}
          aria-invalid={isLinkInvalid}
          onChange={(e) => onChange({ link: e.target.value })}
          className="addItem__input"
        />
      </div>

      <div className="addItem__field addItem__private">
        <div>
          <label htmlFor="add-item-private" className="addItem__label">
            {t("addItem.private")}
          </label>
          <p className="addItem__privateText">{t("addItem.privateDesc")}</p>
        </div>
        <Switch
          id="add-item-private"
          checked={details.isPrivate}
          onChange={(checked) => onChange({ isPrivate: checked })}
        />
      </div>
    </section>
  );
};
