import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Button, Segmented } from "antd";
import { BulbOutlined, PlusOutlined, UserOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { pageStore } from "@stores/pageStore/pageStore.js";

import "./Inspi.less";

export type InspiSource = "all" | "mine" | "visitors";

interface PlaceholderInspi {
  id: number;
  source: Exclude<InspiSource, "all">;
  /** Height ratio of the picture, to mimic a mix of picture formats */
  ratio: number;
}

// UI placeholder: no backend yet, these stand in for uploaded inspirations
const PLACEHOLDER_INSPIS: PlaceholderInspi[] = [
  { id: 1, source: "mine", ratio: 1.33 },
  { id: 2, source: "visitors", ratio: 1 },
  { id: 3, source: "mine", ratio: 1.5 },
  { id: 4, source: "visitors", ratio: 1.25 },
  { id: 5, source: "mine", ratio: 1 },
  { id: 6, source: "visitors", ratio: 1.4 },
  { id: 7, source: "mine", ratio: 1.2 },
  { id: 8, source: "visitors", ratio: 1.33 },
];

export const Inspi: React.FC = observer(() => {
  const { t } = useTranslation();
  const [source, setSource] = useState<InspiSource>("all");

  useEffect(() => {
    pageStore.setMenuSelected("inspi");
  }, []);

  const visibleInspis = PLACEHOLDER_INSPIS.filter(
    (inspi) => source === "all" || inspi.source === source,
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
          <Segmented<InspiSource>
            value={source}
            onChange={setSource}
            options={[
              { value: "all", label: t("inspi.all") },
              { value: "mine", label: t("inspi.fromMe") },
              { value: "visitors", label: t("inspi.fromVisitors") },
            ]}
          />
        </div>

        <div className="inspi__grid" data-testid="inspi-grid">
          {visibleInspis.map((inspi) => (
            <div
              key={inspi.id}
              className="inspi__card"
              data-testid="inspi-card"
            >
              <div
                className="inspi__picture"
                style={{ aspectRatio: `1 / ${inspi.ratio}` }}
              >
                <BulbOutlined className="inspi__pictureIcon" />
              </div>
              <div className="inspi__cardFooter">
                <UserOutlined />
                <span>
                  {inspi.source === "mine"
                    ? t("inspi.uploadedByYou")
                    : t("inspi.uploadedByVisitor")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
