import React, { useEffect, useState } from "react";
import { observer } from "mobx-react";
import { notification } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ITEMS_PATH, getItemPath } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { normalizeLink } from "@helpers/normalizeLink";
import { usePendingPicture } from "@helpers/picture/usePendingPicture";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { itemsStore } from "../itemsStore";
import { createItem } from "../itemApi";
import { canAddItem, getAddItemStatusKey } from "./helpers/getAddItemStatus";
import { ItemPicturePanel } from "./components/ItemPicturePanel";
import {
  EMPTY_ITEM_DETAILS,
  ItemDetails,
  ItemDetailsCard,
} from "./components/ItemDetailsCard";

import "./AddItem.less";

const ITEMS_BUCKET = "items";

/** Trimmed text, or undefined when empty */
const optional = (value: string): string | undefined =>
  value.trim() || undefined;

/**
 * Page to add an item to one's wardrobe: a picture, a title and a category,
 * plus optional details (brand, colors, pattern, size, material, link).
 */
export const AddItem: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = (userStore.language ?? "en") as Language;
  const picture = usePendingPicture(ITEMS_BUCKET);
  const [details, setDetails] = useState<ItemDetails>(EMPTY_ITEM_DETAILS);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  // Remounts the form after "add another", to start from a clean state
  const [formKey, setFormKey] = useState<number>(0);

  useEffect(() => {
    pageStore.setMenuSelected("items");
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
    title: details.title,
    category: details.category,
    link: details.link,
  };
  const isReady = canAddItem(statusInput) && !isSubmitting;

  const goBack = () => navigate(ITEMS_PATH);

  const handleAdd = async (addAnother: boolean) => {
    if (!isReady) return;
    setIsSubmitting(true);
    try {
      const item = await createItem({
        mediaId: picture.mediaId,
        originalMediaId: picture.mediaId,
        title: details.title.trim(),
        category: details.category ?? undefined,
        brand: optional(details.brand),
        size: optional(details.size),
        colors: details.colors,
        pattern: details.pattern ?? undefined,
        material: optional(details.material),
        link: normalizeLink(details.link) ?? undefined,
        private: details.isPrivate,
      });
      picture.markSaved();
      itemsStore.setIsOutOfDate(true);
      notification.success({
        message: t("items.itemAdded"),
        placement: "bottomRight",
      });
      if (addAnother) {
        picture.remove();
        setDetails(EMPTY_ITEM_DETAILS);
        setFormKey((key) => key + 1);
        setIsSubmitting(false);
        window.scroll({ top: 0, left: 0 });
      } else {
        navigate(item?.id ? getItemPath(item.id) : ITEMS_PATH);
      }
    } catch (err) {
      console.error(err);
      notifyError(err, t("addItem.addFailed"));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="addItem">
      <div className="addItem__page">
        <nav className="addItem__breadcrumb" aria-label="Breadcrumb">
          <button
            type="button"
            className="addItem__breadcrumbBack"
            onClick={goBack}
          >
            <ArrowLeftOutlined className="addItem__breadcrumbArrow" />
            {t("items.yourItems")}
          </button>
          <span className="addItem__breadcrumbSeparator" aria-hidden="true">
            /
          </span>
          <span className="addItem__breadcrumbCurrent" aria-current="page">
            {t("items.addAnItem")}
          </span>
        </nav>

        <header className="addItem__header">
          <h1 className="addItem__title">{t("items.addAnItem")}</h1>
          <p className="addItem__tagline">{t("addItem.tagline")}</p>
        </header>

        <div className="addItem__layout" key={formKey}>
          <div className="addItem__visual">
            <ItemPicturePanel
              pictureUrl={picture.previewUrl}
              isUploading={picture.isUploading}
              onPictureChange={picture.choose}
              onRemove={picture.remove}
            />
            <p className="addItem__hint">{t("addItem.pictureTip")}</p>
          </div>
          <div className="addItem__side">
            <ItemDetailsCard
              details={details}
              language={language}
              gender={userStore.gender}
              onChange={(changes) =>
                setDetails((prev) => ({ ...prev, ...changes }))
              }
            />
          </div>
        </div>

        <div className="addItem__actionBar">
          <p className="addItem__status" aria-live="polite">
            {isSubmitting
              ? t("addItem.adding")
              : t(getAddItemStatusKey(statusInput))}
          </p>
          <div className="addItem__actions">
            <button
              type="button"
              className="addItem__button addItem__button--secondary addItem__button--large"
              onClick={goBack}
              disabled={isSubmitting}
            >
              {t("main.cancel")}
            </button>
            <button
              type="button"
              className="addItem__button addItem__button--secondary addItem__button--large"
              onClick={() => handleAdd(true)}
              disabled={!isReady}
              data-testid="add-item-submit-another"
            >
              {t("addItem.addAnother")}
            </button>
            <button
              type="button"
              className="addItem__button addItem__button--primary addItem__button--large"
              onClick={() => handleAdd(false)}
              disabled={!isReady}
              data-testid="add-item-submit"
            >
              {isSubmitting ? t("addItem.adding") : t("addItem.add")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
