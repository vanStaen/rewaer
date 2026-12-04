import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Button, Segmented, Select } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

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
  const [category, setCategory] = useState<string | null>(null);
  const [season, setSeason] = useState<string | null>(null);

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
              onChange={(value) => setCategory(value ?? null)}
            />
            <Select
              className="inspi__tagFilter"
              allowClear
              value={season ?? undefined}
              placeholder={t("looks.selectSeason")}
              aria-label={t("looks.selectSeason")}
              options={seasonOptions(language)}
              onChange={(value) => setSeason(value ?? null)}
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
