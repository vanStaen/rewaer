import React, { useMemo } from "react";
import { Button, Segmented, Select } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { seasons } from "@lib/data/seasons";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Item } from "@type/itemTypes";

import {
  AssistantColorMood,
  AssistantFocus,
  AssistantOptions,
  AssistantSeason,
} from "../helpers/generateLooks";
import { ItemOption } from "./ItemOption";

interface AssistantControlsProps {
  options: AssistantOptions;
  items: Item[];
  language: Language;
  getItemSubtitle: (item: Item) => string;
  onChange: (options: Partial<AssistantOptions>) => void;
  onShuffle: () => void;
}

const FOCUSES: AssistantFocus[] = ["forgotten", "favorites", "balanced"];
const COLOR_MOODS: AssistantColorMood[] = ["any", "neutral", "colorful"];
const SEASONS: AssistantSeason[] = ["any", "S1", "S2", "S3"];

/** What the user asks of the assistant: every change proposes new looks */
export const AssistantControls: React.FC<AssistantControlsProps> = ({
  options,
  items,
  language,
  getItemSubtitle,
  onChange,
  onShuffle,
}) => {
  const { t } = useTranslation();

  const itemsById = useMemo(
    () => new Map(items.map((item) => [Number(item.id), item])),
    [items],
  );

  const seasonLabel = (code: AssistantSeason) => {
    const season = seasons.find((entry) => entry.code === code);
    return season ? season[language] : t("assistant.anySeason");
  };

  return (
    <section
      className="assistant__controls"
      aria-label={t("assistant.settings")}
    >
      <div className="assistant__control">
        <span className="assistant__controlLabel" id="assistant-focus">
          {t("assistant.focusLabel")}
        </span>
        <Segmented
          aria-labelledby="assistant-focus"
          value={options.focus}
          options={FOCUSES.map((focus) => ({
            value: focus,
            label: t(`assistant.focus.${focus}`),
          }))}
          onChange={(focus) => onChange({ focus: focus as AssistantFocus })}
        />
      </div>

      <div className="assistant__control">
        <span className="assistant__controlLabel" id="assistant-season">
          {t("assistant.seasonLabel")}
        </span>
        <Segmented
          aria-labelledby="assistant-season"
          value={options.season}
          options={SEASONS.map((season) => ({
            value: season,
            label: seasonLabel(season),
          }))}
          onChange={(season) => onChange({ season: season as AssistantSeason })}
        />
      </div>

      <div className="assistant__control">
        <span className="assistant__controlLabel" id="assistant-colors">
          {t("assistant.colorLabel")}
        </span>
        <Segmented
          aria-labelledby="assistant-colors"
          value={options.colorMood}
          options={COLOR_MOODS.map((mood) => ({
            value: mood,
            label: t(`assistant.colorMood.${mood}`),
          }))}
          onChange={(mood) =>
            onChange({ colorMood: mood as AssistantColorMood })
          }
        />
      </div>

      <div className="assistant__control assistant__control--wide">
        <label className="assistant__controlLabel" htmlFor="assistant-anchor">
          {t("assistant.anchorLabel")}
        </label>
        <Select
          id="assistant-anchor"
          className="assistant__anchor"
          allowClear
          showSearch
          optionFilterProp="label"
          listItemHeight={56}
          placeholder={t("assistant.anchorPlaceholder")}
          value={options.anchorItemId ?? undefined}
          options={items.map((item) => ({
            value: Number(item.id),
            // Searched through: the title, brand and category
            label: [item.title, getItemSubtitle(item)]
              .filter(Boolean)
              .join(" · "),
          }))}
          optionRender={(option) => {
            const item = itemsById.get(Number(option.value));
            return item ? (
              <ItemOption
                item={item}
                subtitle={getItemSubtitle(item)}
                untitled={t("assistant.untitledItem")}
              />
            ) : (
              option.label
            );
          }}
          labelRender={(option) => {
            const item = itemsById.get(Number(option.value));
            return item ? (
              <ItemOption
                item={item}
                subtitle={getItemSubtitle(item)}
                untitled={t("assistant.untitledItem")}
                compact
              />
            ) : (
              option.label
            );
          }}
          onChange={(value?: number) =>
            onChange({ anchorItemId: value ?? null })
          }
        />
      </div>

      <Button
        className="assistant__shuffle"
        type="primary"
        icon={<ReloadOutlined />}
        onClick={onShuffle}
      >
        {t("assistant.newIdeas")}
      </Button>
    </section>
  );
};
