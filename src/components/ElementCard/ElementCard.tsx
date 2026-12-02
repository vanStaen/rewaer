import React, { useEffect, useRef, useState } from "react";
import { notification, Tooltip } from "antd";
import {
  DeleteOutlined,
  EyeInvisibleOutlined,
  ExclamationOutlined,
  FileImageOutlined,
  HeartFilled,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { LikeDislikeButton } from "../LikeDislikeButton/LikeDislikeButton";
import { itemsStore } from "../../pages/Items/itemsStore";
import { looksStore } from "../../pages/Looks/looksStore";
import { userStore } from "@stores/userStore/userStore.js";

import { archiveItem } from "../../pages/Items/actions/archiveItem";
import { deleteItem } from "../../pages/Items/actions/deleteItem";
import { updateFavoriteItem } from "../../pages/Items/actions/updateFavoriteItem";
import { updatePrivateItem } from "../../pages/Items/actions/updatePrivateItem";

import { archiveLook } from "../../pages/Looks/actions/archiveLook";
import { deleteLook } from "../../pages/Looks/actions/deleteLook";
import { updateFavoriteLook } from "../../pages/Looks/actions/updateFavoriteLook";
import { updatePrivateLook } from "../../pages/Looks/actions/updatePrivateLook";

import { getPictureUrl } from "@helpers/picture/getPictureUrl";
import { UserAvatar } from "../UserAvatar/UserAvatar.jsx";
import { LookPatchwork } from "../LookPatchwork/LookPatchwork";
import { ElementCardMenu } from "./ElementCardMenu";
import { ElementCardProps } from "./ElementCardTypes";

import "./ElementCard.less";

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
  // Looks created from wardrobe items have no photo: show a patchwork instead
  const isPatchwork = !isItem && !element.mediaId;

  // Item-specific checks
  const hasMissingBrand = isItem && (element as any).brand === null;
  const hasMissingCategory = (element as any).category === null;
  const hasMissingColor = isItem
    ? (element as any).colors && (element as any).colors.length === 0
    : false;
  const hasMissingPattern = isItem && (element as any).pattern === null;
  const hasMissingInfo =
    hasMissingBrand ||
    hasMissingCategory ||
    hasMissingColor ||
    hasMissingPattern;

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
    if (!isVisible || isPatchwork) return;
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
        console.log(e);
      }
      if (!cancelled) setIsLoading(false);
    };
    loadImage();
    return () => {
      cancelled = true;
    };
  }, [isVisible, isPatchwork, element.mediaId, type]);

  const openDetail = (): void => {
    showDetailView(element);
  };

  const handleFavoriteToggle = (): void => {
    if (isItem) {
      updateFavoriteItem(element.id, !isFavorited);
    } else {
      updateFavoriteLook(element.id, !isFavorited);
    }
    setIsFavorited(!isFavorited);
  };

  const handlePrivateToggle = (): void => {
    if (isItem) {
      itemsStore.setNumberOfPrivateItem(
        itemsStore.numberOfPrivateItem + (isPrivate ? -1 : 1),
      );
      updatePrivateItem(element.id, !isPrivate);
    } else {
      looksStore.setNumberOfPrivateLook(
        looksStore.numberOfPrivateLook + (isPrivate ? -1 : 1),
      );
      updatePrivateLook(element.id, !isPrivate);
    }
    setIsPrivate(!isPrivate);
  };

  const handleArchive = (restore: boolean): void => {
    const archiveAction = isItem ? archiveItem : archiveLook;
    const store = isItem ? itemsStore : looksStore;
    const typeKey = isItem ? "item" : "look";
    const successMessageKey = restore
      ? `${typeKey}s.restoreSuccess`
      : `${typeKey}s.archiveSuccess`;

    archiveAction(element.id, restore)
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
        notification.error({ message: `Error!`, placement: "bottomRight" });
        console.log(error.message);
      });
  };

  const handleDelete = (): void => {
    const deleteAction = isItem ? deleteItem : deleteLook;
    const store = isItem ? itemsStore : looksStore;
    const typeKey = isItem ? "item" : "look";
    const successMessageKey = `${typeKey}s.deletedSuccess`;

    deleteAction(element.id)
      .then(() => {
        notification.success({
          message: t(successMessageKey),
          placement: "bottomRight",
          icon: <DeleteOutlined style={{ color: "green" }} />,
        });
        store.setIsOutOfDate(true);
      })
      .catch((error) => {
        notification.error({ message: `Error!`, placement: "bottomRight" });
        console.log(error.message);
      });
  };

  const missingInfoLabel = isItem
    ? [
        hasMissingBrand && "Brand",
        hasMissingCategory && "Category",
        hasMissingColor && "Color",
        hasMissingPattern && "Pattern",
      ]
        .filter(Boolean)
        .join(", ")
    : "";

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
              mediaIds={(element as any).itemMediaIds}
              size="t"
              alt={element.title}
            />
          )
        ) : loadingError ? (
          <div className="card__mediaError">
            <FileImageOutlined />
            <span>{t(`${isItem ? "item" : "look"}s.pictureNotFound`)}</span>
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

        <div className="card__badges">
          {!element.active && (
            <span className="card__badge">
              <StopOutlined /> {t("main.archived")}
            </span>
          )}
          {isPrivate && (
            <Tooltip title={t("main.isPrivate")}>
              <span className="card__badge">
                <EyeInvisibleOutlined />
              </span>
            </Tooltip>
          )}
          {isFavorited && (
            <span className="card__badge card__badge--favorite">
              <HeartFilled />
            </span>
          )}
        </div>

        {hasMissingInfo && !isShared && (
          <Tooltip
            title={`${t(`${isItem ? "item" : "look"}s.missing`)}: ${missingInfoLabel}`}
          >
            <span className="card__missingInfo">
              <ExclamationOutlined />
            </span>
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
          {element.active && !isPrivate && (
            <div className="card__likes">
              <LikeDislikeButton
                id={element.id}
                mediaId={element.mediaId}
                arrayLikes={element.likes}
                arrayDislikes={element.dislikes}
                type={likeDislikeType}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
