import React from "react";
import { Input, Select, Switch } from "antd";
import { LinkOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  lookCategoryOptions,
  seasonOptions,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { isInvalidInspirationLink } from "../helpers/getAddInspirationStatus";

export interface InspirationDetails {
  link: string;
  text: string;
  category: string | null;
  season: string | null;
  isPrivate: boolean;
}

interface InspirationDetailsCardProps {
  details: InspirationDetails;
  language: Language;
  onChange: (changes: Partial<InspirationDetails>) => void;
}

export const TEXT_MAX_LENGTH = 280;

export const InspirationDetailsCard: React.FC<InspirationDetailsCardProps> = ({
  details,
  language,
  onChange,
}) => {
  const { t } = useTranslation();
  const isLinkInvalid = isInvalidInspirationLink(details.link);

  return (
    <section className="addInspiration__card">
      <h2 className="addInspiration__cardTitle">
        {t("addInspiration.details")}
      </h2>
      <p className="addInspiration__cardText">
        {t("addInspiration.detailsDesc")}
      </p>

      <div className="addInspiration__fieldRow">
        <div className="addInspiration__field">
          <label
            htmlFor="add-inspiration-category"
            className="addInspiration__label"
          >
            {t("createLook.category")}
          </label>
          <Select
            id="add-inspiration-category"
            size="large"
            allowClear
            value={details.category ?? undefined}
            placeholder={t("looks.selectCategory")}
            options={lookCategoryOptions(language)}
            onChange={(value) => onChange({ category: value ?? null })}
            className="addInspiration__select"
          />
        </div>
        <div className="addInspiration__field">
          <label
            htmlFor="add-inspiration-season"
            className="addInspiration__label"
          >
            {t("createLook.season")}
          </label>
          <Select
            id="add-inspiration-season"
            size="large"
            allowClear
            value={details.season ?? undefined}
            placeholder={t("looks.selectSeason")}
            options={seasonOptions(language)}
            onChange={(value) => onChange({ season: value ?? null })}
            className="addInspiration__select"
          />
        </div>
      </div>

      <div className="addInspiration__field">
        <label htmlFor="add-inspiration-link" className="addInspiration__label">
          {t("addInspiration.link")}
        </label>
        <Input
          id="add-inspiration-link"
          size="large"
          type="url"
          inputMode="url"
          value={details.link}
          prefix={<LinkOutlined aria-hidden="true" />}
          placeholder={t("addInspiration.linkPlaceholder")}
          status={isLinkInvalid ? "error" : undefined}
          aria-invalid={isLinkInvalid}
          onChange={(e) => onChange({ link: e.target.value })}
          className="addInspiration__input"
        />
      </div>

      <div className="addInspiration__field">
        <label htmlFor="add-inspiration-text" className="addInspiration__label">
          {t("addInspiration.text")}
        </label>
        <Input.TextArea
          id="add-inspiration-text"
          value={details.text}
          maxLength={TEXT_MAX_LENGTH}
          showCount
          autoSize={{ minRows: 3, maxRows: 6 }}
          placeholder={t("addInspiration.textPlaceholder")}
          onChange={(e) => onChange({ text: e.target.value })}
          className="addInspiration__textarea"
        />
      </div>

      <div className="addInspiration__field addInspiration__private">
        <div>
          <label
            htmlFor="add-inspiration-private"
            className="addInspiration__label"
          >
            {t("moodboard.private")}
          </label>
          <p className="addInspiration__privateText">
            {t("addInspiration.privateDesc")}
          </p>
        </div>
        <Switch
          id="add-inspiration-private"
          checked={details.isPrivate}
          onChange={(checked) => onChange({ isPrivate: checked })}
        />
      </div>
    </section>
  );
};
