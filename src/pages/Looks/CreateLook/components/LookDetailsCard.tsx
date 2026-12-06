import React from "react";
import { Input, Select } from "antd";
import { useTranslation } from "react-i18next";

import { lookCategory } from "@lib/data/categories";
import { seasons } from "@lib/data/seasons";

type Language = "en" | "de" | "fr";

interface LookDetailsCardProps {
  title: string;
  category?: string | null;
  season?: string | null;
  language: Language;
  onTitleChange: (value: string) => void;
  onCategoryChange?: (value: string | null) => void;
  onSeasonChange?: (value: string | null) => void;
  /** Description under the title of the card (default: lookDetailsDesc) */
  description?: string;
  /** Only the title: no category nor season (a look for someone else) */
  titleOnly?: boolean;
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
  onTitleChange,
  onCategoryChange,
  onSeasonChange,
  description,
  titleOnly = false,
}) => {
  const { t } = useTranslation();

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
        <Input
          id="create-look-title"
          size="large"
          value={title}
          maxLength={120}
          placeholder={t("createLook.titlePlaceholder")}
          onChange={(e) => onTitleChange(e.target.value)}
          className="createLook__input"
        />
      </div>

      {!titleOnly && (
        <>
          <div className="createLook__field">
            <label htmlFor="create-look-category" className="createLook__label">
              {t("createLook.category")}
            </label>
            <Select
              id="create-look-category"
              size="large"
              allowClear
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
              value={season ?? undefined}
              placeholder={t("looks.selectSeason")}
              options={toOptions(seasons, language)}
              onChange={(value) => onSeasonChange?.(value ?? null)}
              className="createLook__select"
            />
          </div>
        </>
      )}
    </section>
  );
};
