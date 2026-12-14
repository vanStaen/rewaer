import React, { useEffect, useMemo, useState } from "react";
import { observer } from "mobx-react";
import { notification } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ITEMS_PATH, getItemPath } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { normalizeLink } from "@helpers/normalizeLink";
import { usePendingPicture } from "@helpers/picture/usePendingPicture";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { itemsStore } from "../itemsStore";
import { createItem } from "../itemApi";
import { SavingOverlay } from "@components/SavingOverlay/SavingOverlay";
import { canAddItem, getAddItemStatusKey } from "./helpers/getAddItemStatus";
import { ItemPicturePanel } from "./components/ItemPicturePanel";
import {
  EMPTY_ITEM_DETAILS,
  ItemDetails,
  ItemDetailsCard,
  ItemSuggestions,
} from "./components/ItemDetailsCard";
import { useRedirectIfLoggedOut } from "@hooks/useRedirectIfLoggedOut";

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

  useEffect(() => {
    pageStore.setMenuSelected("items");
    window.scroll({ top: 0, left: 0 });
    // The user's items feed the suggestions of the text fields
    if (!itemsStore.items?.length || itemsStore.isOutOfDate) {
      itemsStore.loadItems();
    }
  }, []);

  useRedirectIfLoggedOut();

  // Values the user already typed for their own items
  const suggestions = useMemo<ItemSuggestions>(() => {
    const ownItems = (itemsStore.items ?? []).filter(
      (item) =>
        !item.user?.id || parseInt(String(item.user.id)) === userStore.id,
    );
    const valuesOf = (field: keyof ItemSuggestions) =>
      ownItems.map((item) => item[field] ?? "");
    return {
      title: valuesOf("title"),
      brand: valuesOf("brand"),
      size: valuesOf("size"),
      material: valuesOf("material"),
    };
  }, [itemsStore.items, userStore.id]);

  const statusInput = {
    hasPicture: Boolean(picture.mediaId),
    isUploading: picture.isUploading,
    title: details.title,
    category: details.category,
    link: details.link,
  };
  const isReady = canAddItem(statusInput) && !isSubmitting;

  const goBack = () => navigate(ITEMS_PATH);

  const handleAdd = async () => {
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
      // Refresh the list before leaving, so that the new item is already
      // there when its detail page opens (the overlay stays up meanwhile)
      await itemsStore.loadItems();
      notification.success({
        message: t("items.itemAdded"),
        placement: "bottomRight",
      });
      navigate(item?.id ? getItemPath(item.id) : ITEMS_PATH);
    } catch (err) {
      console.error(err);
      notifyError(err, t("addItem.addFailed"));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="addItem">
      {isSubmitting && <SavingOverlay label={t("addItem.adding")} />}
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

        <div className="addItem__layout">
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
              suggestions={suggestions}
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
              className="addItem__button addItem__button--primary addItem__button--large"
              onClick={handleAdd}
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
