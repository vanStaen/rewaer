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
  onChange: (changes: Partial<ItemDetails>) => void;
}

export const ItemDetailsCard: React.FC<ItemDetailsCardProps> = ({
  details,
  language,
  gender,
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
        <Input
          id="add-item-title"
          size="large"
          maxLength={100}
          value={details.title}
          placeholder={t("addItem.titlePlaceholder")}
          aria-required="true"
          onChange={(e) => onChange({ title: e.target.value })}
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
          <Input
            id="add-item-brand"
            size="large"
            maxLength={100}
            value={details.brand}
            onChange={(e) => onChange({ brand: e.target.value })}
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
          <Input
            id="add-item-size"
            size="large"
            maxLength={20}
            value={details.size}
            onChange={(e) => onChange({ size: e.target.value })}
            className="addItem__input"
          />
        </div>
        <div className="addItem__field">
          <label htmlFor="add-item-material" className="addItem__label">
            {t("itemDetail.material")}
          </label>
          <Input
            id="add-item-material"
            size="large"
            maxLength={100}
            value={details.material}
            placeholder={t("itemDetail.materialPlaceholder")}
            onChange={(e) => onChange({ material: e.target.value })}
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
