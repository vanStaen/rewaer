import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { observer } from "mobx-react";
import { notification } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

import { looksStore } from "../looksStore";
import { itemsStore } from "@pages/Items/itemsStore";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { postNewLook } from "../lookApi";
import { SavingOverlay } from "@components/SavingOverlay/SavingOverlay";
import { getPictureUrl } from "@helpers/picture/getPictureUrl";
import { deletePicture } from "@helpers/picture/deletePicture";
import { getCategoryLabel } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { Item } from "@type/itemTypes";

import {
  CreateLookMode,
  canCreateLook,
  getStatusMessageKey,
} from "./helpers/getStatusMessageKey";
import { ModeSelector } from "./components/ModeSelector";
import { PhotoPanel } from "./components/PhotoPanel";
import { ItemsPanel } from "./components/ItemsPanel";
import { ItemPickerModal } from "./components/ItemPickerModal";
import { LookDetailsCard } from "./components/LookDetailsCard";

import "./CreateLook.less";
import { notifyError } from "@helpers/notifyError";
import { useRedirectIfLoggedOut } from "@hooks/useRedirectIfLoggedOut";

type Language = "en" | "de" | "fr";

export const CreateLook: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedItemId = Number(searchParams.get("item")) || null;

  const [mode, setMode] = useState<CreateLookMode>(
    preselectedItemId ? "items" : "photo",
  );
  const [mediaId, setMediaId] = useState<string>("");
  const [mediaUrl, setMediaUrl] = useState<string>("");
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>(
    preselectedItemId ? [preselectedItemId] : [],
  );
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [title, setTitle] = useState<string>("");
  const [category, setCategory] = useState<string | null>(null);
  const [season, setSeason] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Uploaded photo that hasn't been turned into a look yet (cleaned up on leave)
  const pendingMediaIdRef = useRef<string>("");

  const language = (userStore.language ?? "en") as Language;
  const gender: number | null = userStore.gender;

  useEffect(() => {
    pageStore.setMenuSelected("looks");
    window.scroll({ top: 0, left: 0 });
    if (itemsStore.items.length === 0 || itemsStore.isOutOfDate) {
      itemsStore.loadItems();
    }
    // The user's looks feed the suggestions of the title field
    if (!looksStore.looks?.length || looksStore.isOutOfDate) {
      looksStore.loadLooks();
    }
    return () => {
      if (pendingMediaIdRef.current) {
        deletePicture(pendingMediaIdRef.current, "looks");
      }
    };
  }, []);

  useRedirectIfLoggedOut();

  // Load the preview of the uploaded photo
  useEffect(() => {
    if (!mediaId) {
      setMediaUrl("");
      return;
    }
    let isMounted = true;
    const loadPreview = async () => {
      setIsLoadingPreview(true);
      try {
        const url = await getPictureUrl(mediaId, "looks", "m");
        await new Promise<void>((resolve, reject) => {
          const img = new window.Image();
          img.onload = () => resolve();
          img.onerror = reject;
          img.src = url;
        });
        if (isMounted) setMediaUrl(url);
      } catch (err) {
        notification.error({
          message: t("main.error"),
          description: t("main.errorLoadingImage"),
          placement: "bottomRight",
        });
        console.error(err);
      }
      if (isMounted) setIsLoadingPreview(false);
    };
    loadPreview();
    return () => {
      isMounted = false;
    };
  }, [mediaId]);

  const availableItems = useMemo(
    () =>
      itemsStore.items.filter(
        (item) =>
          item.active &&
          (!item.user?.id || parseInt(String(item.user.id)) === userStore.id),
      ),
    [itemsStore.items, userStore.id],
  );

  const titleSuggestions = useMemo(
    () =>
      (looksStore.looks ?? [])
        .filter(
          (look) =>
            !look.user?.id || parseInt(String(look.user.id)) === userStore.id,
        )
        .map((look) => look.title),
    [looksStore.looks, userStore.id],
  );

  const selectedItems = useMemo(
    () =>
      selectedItemIds
        .map((id) => itemsStore.items.find((item) => Number(item.id) === id))
        .filter((item): item is Item => Boolean(item)),
    [selectedItemIds, itemsStore.items],
  );

  const getItemSubtitle = useCallback(
    (item: Item) =>
      [item.brand, getCategoryLabel(item.category, gender, language)]
        .filter(Boolean)
        .join(" · "),
    [gender, language],
  );

  const handlePhotoUploaded = async (newMediaId: string) => {
    // Replacing a photo: the previous upload is no longer needed
    if (mediaId) {
      deletePicture(mediaId, "looks");
    }
    pendingMediaIdRef.current = newMediaId;
    setMediaId(newMediaId);
  };

  const handlePhotoRemove = () => {
    if (mediaId) {
      deletePicture(mediaId, "looks");
    }
    pendingMediaIdRef.current = "";
    setMediaId("");
  };

  const statusInput = {
    mode,
    hasPhoto: Boolean(mediaId) && !isLoadingPreview,
    hasItems: selectedItems.length > 0,
    hasTitle: title.trim().length > 0,
  };
  const isReady = canCreateLook(statusInput) && !isSubmitting;

  const goBack = () => navigate("/looks");

  const handleCreate = async () => {
    if (!isReady) return;
    setIsSubmitting(true);
    try {
      // A look created from items has no photo of its own: a patchwork of
      // the item pictures is displayed as cover instead.
      const photoMediaId = mode === "photo" ? mediaId : undefined;
      await postNewLook({
        title: title.trim(),
        category,
        season: season ?? undefined,
        mediaId: photoMediaId,
        originalMediaId: photoMediaId,
        items: mode === "items" ? selectedItemIds : [],
      });
      if (mode === "photo") {
        pendingMediaIdRef.current = "";
      }
      notification.success({
        message: t("looks.lookAdded"),
        placement: "bottomRight",
      });
      looksStore.setIsOutOfDate(true);
      // Refresh the list before leaving, so that the new look is already
      // there when the page opens (the overlay stays up meanwhile)
      await looksStore.loadLooks();
      navigate("/looks");
    } catch (err) {
      console.error(err);
      notifyError(err, t("createLook.createFailed"));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="createLook">
      {isSubmitting && <SavingOverlay label={t("createLook.creating")} />}
      <div className="createLook__page">
        <nav className="createLook__breadcrumb" aria-label="Breadcrumb">
          <button
            type="button"
            className="createLook__breadcrumbBack"
            onClick={goBack}
          >
            <ArrowLeftOutlined className="createLook__breadcrumbArrow" />
            {t("looks.allLooks")}
          </button>
          <span className="createLook__breadcrumbSeparator" aria-hidden="true">
            /
          </span>
          <span className="createLook__breadcrumbCurrent" aria-current="page">
            {t("looks.createALook")}
          </span>
        </nav>

        <header className="createLook__header">
          <h1 className="createLook__title">{t("looks.createALook")}</h1>
          <p className="createLook__tagline">{t("createLook.tagline")}</p>
        </header>

        <ModeSelector mode={mode} onChange={setMode} />

        <div className="createLook__layout">
          <div className="createLook__visual">
            {mode === "photo" ? (
              <PhotoPanel
                mediaUrl={mediaUrl}
                isLoadingPreview={isLoadingPreview}
                onUploaded={handlePhotoUploaded}
                onRemove={handlePhotoRemove}
              />
            ) : (
              <ItemsPanel
                selectedItems={selectedItems}
                getItemSubtitle={getItemSubtitle}
                onAddItems={() => setIsPickerOpen(true)}
                onRemoveItem={(id) =>
                  setSelectedItemIds((prev) =>
                    prev.filter((value) => value !== id),
                  )
                }
              />
            )}
            <p className="createLook__hint">
              {mode === "photo"
                ? t("createLook.photoTip")
                : t("createLook.itemsTip")}
            </p>
          </div>

          <div className="createLook__side">
            <LookDetailsCard
              title={title}
              category={category}
              season={season}
              language={language}
              titleSuggestions={titleSuggestions}
              onTitleChange={setTitle}
              onCategoryChange={setCategory}
              onSeasonChange={setSeason}
            />
            <aside className="createLook__note">
              <h3 className="createLook__noteTitle">
                {t("createLook.rediscoverTitle")}
              </h3>
              <p className="createLook__noteText">
                {t("createLook.rediscoverText")}
              </p>
            </aside>
          </div>
        </div>

        <div className="createLook__actionBar">
          <p className="createLook__status" aria-live="polite">
            {t(getStatusMessageKey(statusInput))}
          </p>
          <div className="createLook__actions">
            <button
              type="button"
              className="createLook__button createLook__button--secondary createLook__button--large"
              onClick={goBack}
              disabled={isSubmitting}
            >
              {t("main.cancel")}
            </button>
            <button
              type="button"
              className="createLook__button createLook__button--primary createLook__button--large"
              onClick={handleCreate}
              disabled={!isReady}
              data-testid="create-look-submit"
            >
              {isSubmitting ? t("createLook.creating") : t("createLook.create")}
            </button>
          </div>
        </div>
      </div>

      <ItemPickerModal
        open={isPickerOpen}
        items={availableItems}
        isLoading={itemsStore.isLoading}
        selectedIds={selectedItemIds}
        getItemSubtitle={getItemSubtitle}
        onConfirm={(ids) => {
          setSelectedItemIds(ids);
          setIsPickerOpen(false);
        }}
        onClose={() => setIsPickerOpen(false)}
      />
    </div>
  );
});
