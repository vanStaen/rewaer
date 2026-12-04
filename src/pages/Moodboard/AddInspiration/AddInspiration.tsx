import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { notification } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { MOODBOARD_PATH } from "@helpers/routes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  canAddInspiration,
  getAddInspirationStatusKey,
} from "./helpers/getAddInspirationStatus";
import { InspirationPicturePanel } from "./components/InspirationPicturePanel";
import {
  InspirationDetails,
  InspirationDetailsCard,
} from "./components/InspirationDetailsCard";

import "./AddInspiration.less";

const EMPTY_DETAILS: InspirationDetails = {
  link: "",
  text: "",
  category: null,
  season: null,
  isPrivate: false,
};

/**
 * Page to add an inspiration to one's moodboard: a picture and/or a link,
 * with an optional text and the same tags as looks.
 * UI only: nothing is saved yet.
 */
export const AddInspiration: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = (userStore.language ?? "en") as Language;
  const [pictureUrl, setPictureUrl] = useState<string>("");
  const [details, setDetails] = useState<InspirationDetails>(EMPTY_DETAILS);

  useEffect(() => {
    pageStore.setMenuSelected("moodboard");
    window.scroll({ top: 0, left: 0 });
  }, []);

  // Free the local preview when it is replaced or the page is left
  useEffect(
    () => () => {
      if (pictureUrl) URL.revokeObjectURL(pictureUrl);
    },
    [pictureUrl],
  );

  const statusInput = { hasPicture: Boolean(pictureUrl), link: details.link };
  const isReady = canAddInspiration(statusInput);

  const goBack = () => navigate(MOODBOARD_PATH);

  const handleAdd = () => {
    if (!isReady) return;
    // No backend yet: tell the user instead of pretending to save
    notification.info({
      message: t("moodboard.comingSoon"),
      description: t("addInspiration.notSavedYet"),
      placement: "bottomRight",
    });
  };

  return (
    <div className="addInspiration">
      <div className="addInspiration__page">
        <nav className="addInspiration__breadcrumb" aria-label="Breadcrumb">
          <button
            type="button"
            className="addInspiration__breadcrumbBack"
            onClick={goBack}
          >
            <ArrowLeftOutlined className="addInspiration__breadcrumbArrow" />
            {t("moodboard.yourMoodboard")}
          </button>
          <span
            className="addInspiration__breadcrumbSeparator"
            aria-hidden="true"
          >
            /
          </span>
          <span
            className="addInspiration__breadcrumbCurrent"
            aria-current="page"
          >
            {t("moodboard.addInspiration")}
          </span>
        </nav>

        <header className="addInspiration__header">
          <h1 className="addInspiration__title">
            {t("moodboard.addInspiration")}
          </h1>
          <p className="addInspiration__tagline">
            {t("addInspiration.tagline")}
          </p>
        </header>

        <div className="addInspiration__layout">
          <div className="addInspiration__visual">
            <InspirationPicturePanel
              pictureUrl={pictureUrl}
              onPictureChange={(file) =>
                setPictureUrl(URL.createObjectURL(file))
              }
              onRemove={() => setPictureUrl("")}
            />
          </div>
          <div className="addInspiration__side">
            <InspirationDetailsCard
              details={details}
              language={language}
              onChange={(changes) =>
                setDetails((prev) => ({ ...prev, ...changes }))
              }
            />
          </div>
        </div>

        <div className="addInspiration__actionBar">
          <p className="addInspiration__status" aria-live="polite">
            {t(getAddInspirationStatusKey(statusInput))}
          </p>
          <div className="addInspiration__actions">
            <button
              type="button"
              className="addInspiration__button addInspiration__button--secondary addInspiration__button--large"
              onClick={goBack}
            >
              {t("main.cancel")}
            </button>
            <button
              type="button"
              className="addInspiration__button addInspiration__button--primary addInspiration__button--large"
              onClick={handleAdd}
              disabled={!isReady}
              data-testid="add-inspiration-submit"
            >
              {t("addInspiration.add")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
