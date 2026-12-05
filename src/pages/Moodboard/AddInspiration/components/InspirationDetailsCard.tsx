import React from "react";
import { Input, Switch } from "antd";
import { LinkOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import {
  LinkedItem,
  LinkedLook,
  LinkedSelection,
} from "@type/inspirationTypes";
import { LinkedElementsField } from "../../LinkedElements/LinkedElementsField";
import { isInvalidInspirationLink } from "../helpers/getAddInspirationStatus";

export interface InspirationDetails {
  link: string;
  text: string;
  /** The items and looks of the user it is linked to */
  linked: LinkedSelection;
  isPrivate: boolean;
}

/** The items and looks the inspiration can be linked to */
export interface Linkables {
  items: LinkedItem[];
  looks: LinkedLook[];
  isLoading: boolean;
  load: () => void;
  getItemSubtitle: (item: LinkedItem) => string;
}

interface InspirationDetailsCardProps {
  details: InspirationDetails;
  linkables: Linkables;
  onChange: (changes: Partial<InspirationDetails>) => void;
}

export const TEXT_MAX_LENGTH = 280;

export const InspirationDetailsCard: React.FC<InspirationDetailsCardProps> = ({
  details,
  linkables,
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

      <div className="addInspiration__field">
        <span className="addInspiration__label" id="add-inspiration-linked">
          {t("inspirationLinks.itemsAndLooks")}
        </span>
        <div aria-labelledby="add-inspiration-linked" role="group">
          <LinkedElementsField
            buttonLabel={t("inspirationLinks.linkItemsAndLooks")}
            pickerTitle={t("inspirationLinks.pickerTitle")}
            items={linkables.items}
            looks={linkables.looks}
            isLoading={linkables.isLoading}
            selection={details.linked}
            onChange={(linked) => onChange({ linked })}
            getItemSubtitle={linkables.getItemSubtitle}
            onOpen={linkables.load}
          />
        </div>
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
