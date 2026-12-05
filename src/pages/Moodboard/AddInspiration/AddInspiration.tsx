import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { notification } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { MOODBOARD_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { addInspiration } from "../moodboardApi";
import { useInspirationPicture } from "../useInspirationPicture";
import {
  canAddInspiration,
  getAddInspirationStatusKey,
} from "./helpers/getAddInspirationStatus";
import { InspirationPicturePanel } from "./components/InspirationPicturePanel";
import {
  useItemSubtitle,
  useOwnLinkables,
} from "../LinkedElements/useLinkables";
import {
  InspirationDetails,
  InspirationDetailsCard,
} from "./components/InspirationDetailsCard";

import "./AddInspiration.less";

const EMPTY_DETAILS: InspirationDetails = {
  link: "",
  text: "",
  linked: { items: [], looks: [] },
  isPrivate: false,
};

/**
 * Page to add an inspiration to one's moodboard: a picture, with an optional
 * link and text, linked to some of one's items and looks.
 */
export const AddInspiration: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const linkables = {
    ...useOwnLinkables(),
    getItemSubtitle: useItemSubtitle(userStore.gender),
  };
  const picture = useInspirationPicture();
  const [details, setDetails] = useState<InspirationDetails>(EMPTY_DETAILS);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    pageStore.setMenuSelected("moodboard");
    window.scroll({ top: 0, left: 0 });
  }, []);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  const statusInput = {
    hasPicture: Boolean(picture.mediaId),
    isUploading: picture.isUploading,
    link: details.link,
  };
  const isReady = canAddInspiration(statusInput) && !isSubmitting;

  const goBack = () => navigate(MOODBOARD_PATH);

  const handleAdd = async () => {
    if (!isReady) return;
    setIsSubmitting(true);
    try {
      await addInspiration({
        mediaId: picture.mediaId,
        items: details.linked.items,
        looks: details.linked.looks,
        text: details.text.trim() || null,
        link: details.link.trim() || null,
        private: details.isPrivate,
      });
      picture.markSaved();
      notification.success({
        message: t("addInspiration.added"),
        placement: "bottomRight",
      });
      navigate(MOODBOARD_PATH);
    } catch (err) {
      console.error(err);
      notifyError(err, t("addInspiration.addFailed"));
      setIsSubmitting(false);
    }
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
              pictureUrl={picture.previewUrl}
              isUploading={picture.isUploading}
              onPictureChange={picture.choose}
              onRemove={picture.remove}
            />
          </div>
          <div className="addInspiration__side">
            <InspirationDetailsCard
              details={details}
              linkables={linkables}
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
              disabled={isSubmitting}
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
              {isSubmitting
                ? t("addInspiration.adding")
                : t("addInspiration.add")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
