import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Button, Segmented, Select } from "antd";
import { EyeOutlined, PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ADD_INSPIRATION_PATH } from "@helpers/routes";
import { InspirationSource } from "@type/inspirationTypes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  lookCategoryOptions,
  seasonOptions,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { isPrivateInspiration } from "./helpers/isPrivateInspiration";
import { InspirationCard } from "./InspirationCard/InspirationCard";
import { PLACEHOLDER_INSPIRATIONS } from "./placeholderInspirations";

import "./Moodboard.less";

type SourceFilter = "all" | InspirationSource;
type VisibilityFilter = "all" | "public" | "private";

export const Moodboard: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = (userStore.language ?? "en") as Language;
  const [source, setSource] = useState<SourceFilter>("all");
  const [visibility, setVisibility] = useState<VisibilityFilter>("all");
  // Tag filters live in the URL, so the tag links of the cards can set them
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category");
  const season = searchParams.get("season");
  const setTagFilter = (key: "category" | "season", value: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    setSearchParams(params);
  };

  useEffect(() => {
    pageStore.setMenuSelected("moodboard");
  }, []);

  const visibleInspirations = PLACEHOLDER_INSPIRATIONS.filter(
    (inspiration) =>
      (source === "all" || inspiration.source === source) &&
      (visibility === "all" ||
        isPrivateInspiration(inspiration) === (visibility === "private")) &&
      (!category || inspiration.category === category) &&
      (!season || inspiration.season === season),
  );

  return (
    <div className="moodboard__main">
      <div className="moodboard__page">
        <div className="moodboard__header">
          <div className="moodboard__heading">
            <div className="moodboard__titleRow">
              <h1 className="moodboard__title">
                {t("moodboard.yourMoodboard")}
              </h1>
              <span className="moodboard__count" data-testid="moodboard-count">
                {t("moodboard.comingSoon")}
              </span>
            </div>
            <p className="moodboard__tagline">{t("moodboard.tagline")}</p>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            className="upload-button"
            onClick={() => navigate(ADD_INSPIRATION_PATH)}
          >
            {t("moodboard.addInspiration")}
          </Button>
        </div>

        <div className="moodboard__toolbar">
          <Segmented<SourceFilter>
            value={source}
            onChange={setSource}
            options={[
              { value: "all", label: t("moodboard.all") },
              { value: "mine", label: t("moodboard.fromMe") },
              { value: "visitors", label: t("moodboard.fromVisitors") },
            ]}
          />
          <div className="moodboard__tagFilters">
            <Select<VisibilityFilter>
              className="moodboard__visibility"
              value={visibility}
              onChange={setVisibility}
              aria-label={t("moodboard.visibility")}
              popupMatchSelectWidth={false}
              labelRender={({ label }) => (
                <span className="moodboard__selectLabel">
                  <EyeOutlined /> {label}
                </span>
              )}
              options={[
                { value: "all", label: t("moodboard.allInspirations") },
                { value: "public", label: t("moodboard.publicInspirations") },
                { value: "private", label: t("moodboard.privateInspirations") },
              ]}
            />
            <Select
              className="moodboard__tagFilter"
              allowClear
              value={category ?? undefined}
              placeholder={t("looks.selectCategory")}
              aria-label={t("looks.selectCategory")}
              options={lookCategoryOptions(language)}
              onChange={(value) => setTagFilter("category", value ?? null)}
            />
            <Select
              className="moodboard__tagFilter"
              allowClear
              value={season ?? undefined}
              placeholder={t("looks.selectSeason")}
              aria-label={t("looks.selectSeason")}
              options={seasonOptions(language)}
              onChange={(value) => setTagFilter("season", value ?? null)}
            />
          </div>
        </div>

        {visibleInspirations.length === 0 && (
          <div className="moodboard__empty">{t("moodboard.noInspiration")}</div>
        )}
        <div className="moodboard__grid" data-testid="moodboard-grid">
          {visibleInspirations.map((inspiration) => (
            <InspirationCard
              key={inspiration.id}
              inspiration={inspiration}
              language={language}
            />
          ))}
        </div>
      </div>
    </div>
  );
});
