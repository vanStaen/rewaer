import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Button, Segmented, Select } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { InspiSource } from "@type/inspiTypes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  lookCategoryOptions,
  seasonOptions,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { InspiCard } from "./InspiCard/InspiCard";
import { PLACEHOLDER_INSPIS } from "./placeholderInspis";

import "./Inspi.less";

type SourceFilter = "all" | InspiSource;

export const Inspi: React.FC = observer(() => {
  const { t } = useTranslation();
  const language = (userStore.language ?? "en") as Language;
  const [source, setSource] = useState<SourceFilter>("all");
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
    pageStore.setMenuSelected("inspi");
  }, []);

  const visibleInspis = PLACEHOLDER_INSPIS.filter(
    (inspi) =>
      (source === "all" || inspi.source === source) &&
      (!category || inspi.category === category) &&
      (!season || inspi.season === season),
  );

  return (
    <div className="inspi__main">
      <div className="inspi__page">
        <div className="inspi__header">
          <div className="inspi__heading">
            <div className="inspi__titleRow">
              <h1 className="inspi__title">{t("inspi.yourInspi")}</h1>
              <span className="inspi__count" data-testid="inspi-count">
                {t("inspi.comingSoon")}
              </span>
            </div>
            <p className="inspi__tagline">{t("inspi.tagline")}</p>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            className="upload-button"
            disabled
            title={t("inspi.comingSoon")}
          >
            {t("inspi.addInspi")}
          </Button>
        </div>

        <div className="inspi__toolbar">
          <Segmented<SourceFilter>
            value={source}
            onChange={setSource}
            options={[
              { value: "all", label: t("inspi.all") },
              { value: "mine", label: t("inspi.fromMe") },
              { value: "visitors", label: t("inspi.fromVisitors") },
            ]}
          />
          <div className="inspi__tagFilters">
            <Select
              className="inspi__tagFilter"
              allowClear
              value={category ?? undefined}
              placeholder={t("looks.selectCategory")}
              aria-label={t("looks.selectCategory")}
              options={lookCategoryOptions(language)}
              onChange={(value) => setTagFilter("category", value ?? null)}
            />
            <Select
              className="inspi__tagFilter"
              allowClear
              value={season ?? undefined}
              placeholder={t("looks.selectSeason")}
              aria-label={t("looks.selectSeason")}
              options={seasonOptions(language)}
              onChange={(value) => setTagFilter("season", value ?? null)}
            />
          </div>
        </div>

        {visibleInspis.length === 0 && (
          <div className="inspi__empty">{t("inspi.noInspi")}</div>
        )}
        <div className="inspi__grid" data-testid="inspi-grid">
          {visibleInspis.map((inspi) => (
            <InspiCard key={inspi.id} inspi={inspi} language={language} />
          ))}
        </div>
      </div>
    </div>
  );
});
