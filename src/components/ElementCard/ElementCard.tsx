import React, { useEffect, useRef, useState } from "react";
import { notification, Tooltip } from "antd";
import {
  AppstoreOutlined,
  DeleteOutlined,
  EyeInvisibleOutlined,
  ExclamationOutlined,
  FileImageOutlined,
  HeartFilled,
  PictureOutlined,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LikeDislikeButton } from "../LikeDislikeButton/LikeDislikeButton";
import { itemsStore } from "../../pages/Items/itemsStore";
import { looksStore } from "../../pages/Looks/looksStore";
import { userStore } from "@stores/userStore/userStore.js";

import { updateItem, deleteItem } from "../../pages/Items/itemApi";
import { updateLook, deleteLook } from "../../pages/Looks/lookApi";

import { getPictureUrl } from "@helpers/picture/getPictureUrl";
import { UserAvatar } from "../UserAvatar/UserAvatar.jsx";
import { LookPatchwork } from "../LookPatchwork/LookPatchwork";
import { TapTooltip } from "../TapTooltip/TapTooltip";
import { ElementCardMenu } from "./ElementCardMenu";
import { ElementCardProps } from "./ElementCardTypes";
import {
  FIELD_LABEL_KEYS,
  getMissingInfo,
} from "../../pages/Items/helpers/getMissingInfo";
import {
  LOOK_FIELD_LABEL_KEYS,
  getLookMissingInfo,
} from "../../pages/Looks/helpers/getLookMissingInfo";
import { ITEMS_QUICK_EDIT_PATH, LOOKS_QUICK_EDIT_PATH } from "@helpers/routes";
import { isTouchScreen } from "@helpers/touchScreen";

import "./ElementCard.less";
import { notifyError } from "@helpers/notifyError";

const formatDate = (createdAt: string, language: string): string => {
  let date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    date = new Date(Number(createdAt));
  }
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString(language, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const ElementCard: React.FC<ElementCardProps> = ({
  type,
  element,
  showDetailView,
}) => {
  const { t, i18n } = useTranslation();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isFavorited, setIsFavorited] = useState<boolean>(element.favorite);
  const [isPrivate, setIsPrivate] = useState<boolean>(element.private);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingError, setLoadingError] = useState<boolean>(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);

  const isShared = parseInt(element.user.id.toString()) !== userStore.id;
  const isItem = type === "items";
  const updateElement = isItem ? updateItem : updateLook;
  const deleteElement = isItem ? deleteItem : deleteLook;
  const store = isItem ? itemsStore : looksStore;
  // Looks linked to wardrobe items show a grid of the item pictures. When the
  // look also has a photo, the user can switch between the grid and the photo.
  const itemMediaIds = isItem
    ? []
    : ((element as any).itemMediaIds ?? []).filter(Boolean);
  const hasPhoto = !!element.mediaId;
  const hasItemGrid = itemMediaIds.length > 0;
  const canSwitchView = !isItem && hasPhoto && hasItemGrid;
  // The initial view follows the "showLookItemGrid" display setting; the user
  // can still switch between the photo and the item grid on each card
  const [lookView, setLookView] = useState<"grid" | "photo">(() =>
    userStore.profilSettings?.showLookItemGrid ? "grid" : "photo",
  );
  // Looks without a photo always show the patchwork (empty if no item)
  const isPatchwork =
    !isItem && (!hasPhoto || (canSwitchView && lookView === "grid"));
  // Once the photo has been requested, keep it loaded when switching back
  const [isPhotoRequested, setIsPhotoRequested] = useState<boolean>(false);

  // Items need their core information (category, brand, size, color,
  // pattern), looks a category and a season
  const missingFields: string[] = isItem
    ? getMissingInfo(element as any).map((field) => FIELD_LABEL_KEYS[field])
    : getLookMissingInfo(element as any).map(
        (field) => LOOK_FIELD_LABEL_KEYS[field],
      );
  // Users can hide the missing-info badge via the "showMissingInfo" display
  // setting (shown by default, also for settings saved before it existed)
  const showMissingInfo = userStore.profilSettings?.showMissingInfo !== false;
  const hasMissingInfo = showMissingInfo && missingFields.length > 0;

  // Lazy load the picture once the card is close to the viewport
  useEffect(() => {
    const currentElement = cardRef.current;
    if (!currentElement || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px", threshold: 0.01 },
    );
    observer.observe(currentElement);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isVisible && hasPhoto && !isPatchwork) setIsPhotoRequested(true);
  }, [isVisible, hasPhoto, isPatchwork]);

  useEffect(() => {
    if (!isPhotoRequested) return;
    let cancelled = false;
    const loadImage = async (): Promise<void> => {
      setIsLoading(true);
      setLoadingError(false);
      try {
        const url = await getPictureUrl(element.mediaId as string, type, "t");
        await new Promise<void>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = (err) => reject(new Error(String(err)));
          img.src = url;
        });
        if (!cancelled) setMediaUrl(url);
      } catch (e) {
        if (!cancelled) setLoadingError(true);
        console.error(e);
      }
      if (!cancelled) setIsLoading(false);
    };
    loadImage();
    return () => {
      cancelled = true;
    };
  }, [isPhotoRequested, element.mediaId, type]);

  const toggleLookView = (event: React.MouseEvent): void => {
    // Do not open the detail view when switching between photo and grid
    event.stopPropagation();
    setLookView(lookView === "photo" ? "grid" : "photo");
  };
  const lookViewToggleLabel = t(
    lookView === "photo" ? "looks.showItemGrid" : "looks.showPhoto",
  );

  const openDetail = (): void => {
    showDetailView(element);
  };

  const handleFavoriteToggle = (): void => {
    updateElement(element.id, { favorite: !isFavorited });
    setIsFavorited(!isFavorited);
  };

  const handlePrivateToggle = (): void => {
    if (isItem) {
      itemsStore.setNumberOfPrivateItem(
        itemsStore.numberOfPrivateItem + (isPrivate ? -1 : 1),
      );
    } else {
      looksStore.setNumberOfPrivateLook(
        looksStore.numberOfPrivateLook + (isPrivate ? -1 : 1),
      );
    }
    updateElement(element.id, { private: !isPrivate });
    setIsPrivate(!isPrivate);
  };

  const handleArchive = (restore: boolean): void => {
    const typeKey = isItem ? "item" : "look";
    const successMessageKey = restore
      ? `${typeKey}s.restoreSuccess`
      : `${typeKey}s.archiveSuccess`;

    updateElement(element.id, { active: restore })
      .then(() => {
        notification.success({
          message: t(successMessageKey),
          placement: "bottomRight",
          icon: restore ? (
            <UndoOutlined style={{ color: "green" }} />
          ) : (
            <StopOutlined style={{ color: "green" }} />
          ),
        });
        store.setIsOutOfDate(true);
      })
      .catch((error) => {
        notifyError(error);
        console.error(error);
      });
  };

  const handleDelete = (): void => {
    const typeKey = isItem ? "item" : "look";
    const successMessageKey = `${typeKey}s.deletedSuccess`;

    deleteElement(element.id)
      .then(() => {
        notification.success({
          message: t(successMessageKey),
          placement: "bottomRight",
          icon: <DeleteOutlined style={{ color: "green" }} />,
        });
        store.setIsOutOfDate(true);
      })
      .catch((error) => {
        notifyError(error);
        console.error(error);
      });
  };

  const missingInfoLabel = missingFields.map((key) => t(key)).join(", ");
  const missingInfoTitle = `${t(`${isItem ? "item" : "look"}s.missing`)}: ${missingInfoLabel}`;

  const className = `card card--${type} ${element.active ? "" : "card--archived"}`;
  const testId = `${type}-card-${element.id}`;
  const likeDislikeType = isItem ? "item" : "look";

  return (
    <div ref={cardRef} className={className} data-testid={testId}>
      <div
        className="card__media"
        role="button"
        tabIndex={0}
        onClick={openDetail}
        onKeyDown={(e) => {
          if (e.key === "Enter") openDetail();
        }}
      >
        {isPatchwork ? (
          isVisible && (
            <LookPatchwork
              className="card__patchwork"
              mediaIds={itemMediaIds}
              size="t"
              alt={element.title}
            />
          )
        ) : loadingError ? (
          <div className="card__mediaError">
            <FileImageOutlined />
            <span>{t(`${isItem ? "item" : "look"}s.pictureNotFound`)}</span>
            {element.mediaId && (
              <span className="card__mediaKey">{`${element.mediaId}_t`}</span>
            )}
          </div>
        ) : (
          !isLoading &&
          mediaUrl && (
            <img
              className="card__image"
              src={mediaUrl}
              alt={element.title}
              draggable={false}
            />
          )
        )}

        {canSwitchView && (
          <Tooltip title={lookViewToggleLabel} placement="left">
            <button
              type="button"
              className="card__viewToggle"
              data-testid="card-view-toggle"
              aria-label={lookViewToggleLabel}
              onClick={toggleLookView}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {lookView === "photo" ? (
                <AppstoreOutlined />
              ) : (
                <PictureOutlined />
              )}
            </button>
          </Tooltip>
        )}

        <div className="card__badges">
          {!element.active && (
            <span className="card__badge">
              <StopOutlined /> {t("main.archived")}
            </span>
          )}
          {isPrivate && (
            <TapTooltip title={t("main.isPrivate")}>
              <span
                className="card__badge card__badge--private"
                data-testid="card-private-badge"
                // On touch screens, a tap shows the tooltip instead of
                // opening the element
                onClick={(e) => {
                  if (isTouchScreen()) e.stopPropagation();
                }}
              >
                <EyeInvisibleOutlined /> {t("main.private")}
              </span>
            </TapTooltip>
          )}
          {isFavorited && (
            <span className="card__badge card__badge--favorite">
              <HeartFilled />
            </span>
          )}
        </div>

        {hasMissingInfo && !isShared && (
          <Tooltip title={missingInfoTitle}>
            {/* Opens the quick edit page, to complete the missing information */}
            <Link
              to={isItem ? ITEMS_QUICK_EDIT_PATH : LOOKS_QUICK_EDIT_PATH}
              className="card__missingInfo"
              data-testid="card-missing-info-link"
              aria-label={missingInfoTitle}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <ExclamationOutlined />
            </Link>
          </Tooltip>
        )}
      </div>

      <div className="card__meta">
        <div className="card__row">
          <div
            className={`card__title ${element.active ? "" : "striked"}`}
            title={element.title}
            onClick={openDetail}
          >
            {element.title}
          </div>
          {isShared ? (
            <Tooltip placement="bottom" title={element.user.userName}>
              <div className="card__owner">
                <UserAvatar
                  user={element.user}
                  page={type === "items" ? "items" : "looks"}
                />
              </div>
            </Tooltip>
          ) : (
            <ElementCardMenu
              type={type}
              isActive={element.active}
              isFavorited={isFavorited}
              isPrivate={isPrivate}
              onFavoriteToggle={handleFavoriteToggle}
              onPrivateToggle={handlePrivateToggle}
              onArchive={handleArchive}
              onDelete={handleDelete}
            />
          )}
        </div>
        <div className="card__row">
          <div className="card__date">
            {formatDate(element.createdAt, i18n.language)}
          </div>
          {isPrivate && (
            <div className="card__private">
              <EyeInvisibleOutlined /> {t("main.private")}
            </div>
          )}
          {element.active && !isPrivate && (
            <div className="card__likes">
              <LikeDislikeButton
                id={element.id}
                mediaId={element.mediaId}
                arrayLikes={element.likes}
                arrayDislikes={element.dislikes}
                type={likeDislikeType}
                readOnly
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
