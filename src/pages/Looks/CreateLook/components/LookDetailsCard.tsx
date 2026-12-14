import React from "react";
import { Select } from "antd";
import { useTranslation } from "react-i18next";

import { lookCategory } from "@lib/data/categories";
import { seasons } from "@lib/data/seasons";
import { SuggestInput } from "@components/SuggestInput/SuggestInput";
import { isTouchScreen } from "@helpers/touchScreen";

type Language = "en" | "de" | "fr";

interface LookDetailsCardProps {
  title: string;
  category?: string | null;
  season?: string | null;
  language: Language;
  /** Titles the user already used, offered while typing */
  titleSuggestions?: string[];
  onTitleChange: (value: string) => void;
  onCategoryChange?: (value: string | null) => void;
  onSeasonChange?: (value: string | null) => void;
  /** Description under the title of the card (default: lookDetailsDesc) */
  description?: string;
  /** More fields, after the others */
  children?: React.ReactNode;
}

const toOptions = (
  data: { code: string; [key: string]: string }[],
  language: Language,
) =>
  data.map((option) => ({
    value: option.code,
    label: (option[language] ?? option.en).trim(),
  }));

export const LookDetailsCard: React.FC<LookDetailsCardProps> = ({
  title,
  category,
  season,
  language,
  titleSuggestions = [],
  onTitleChange,
  onCategoryChange,
  onSeasonChange,
  description,
  children,
}) => {
  const { t } = useTranslation();
  const touchScreen = isTouchScreen();

  return (
    <section className="createLook__card createLook__details">
      <h2 className="createLook__cardTitle">{t("createLook.lookDetails")}</h2>
      <p className="createLook__cardText">
        {description ?? t("createLook.lookDetailsDesc")}
      </p>

      <div className="createLook__field">
        <label htmlFor="create-look-title" className="createLook__label">
          {t("createLook.title")}
        </label>
        <SuggestInput
          id="create-look-title"
          value={title}
          maxLength={120}
          placeholder={t("createLook.titlePlaceholder")}
          suggestions={titleSuggestions}
          onChange={onTitleChange}
          className="createLook__input"
        />
      </div>

      <div className="createLook__field">
        <label htmlFor="create-look-category" className="createLook__label">
          {t("createLook.category")}
        </label>
        <Select
          id="create-look-category"
          size="large"
          allowClear
          // No search field on touch screens: it would open the keyboard
          // over this short list
          showSearch={!touchScreen}
          optionFilterProp="label"
          value={category ?? undefined}
          placeholder={t("looks.selectCategory")}
          options={toOptions(lookCategory, language)}
          onChange={(value) => onCategoryChange?.(value ?? null)}
          className="createLook__select"
        />
      </div>

      <div className="createLook__field">
        <label htmlFor="create-look-season" className="createLook__label">
          {t("createLook.season")}
        </label>
        <Select
          id="create-look-season"
          size="large"
          allowClear
          // No search field on touch screens: it would open the keyboard
          // over this short list
          showSearch={!touchScreen}
          optionFilterProp="label"
          value={season ?? undefined}
          placeholder={t("looks.selectSeason")}
          options={toOptions(seasons, language)}
          onChange={(value) => onSeasonChange?.(value ?? null)}
          className="createLook__select"
        />
      </div>
      {children}
    </section>
  );
};
