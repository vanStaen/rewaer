import React, { useEffect, useRef, useState } from "react";
import { notification, Tooltip } from "antd";
import {
  DeleteOutlined,
  ExclamationOutlined,
  EyeInvisibleOutlined,
  FileImageOutlined,
  HeartFilled,
  StopOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { itemsStore } from "../itemsStore";
import { userStore } from "@stores/userStore/userStore.js";
import { archiveItem } from "../actions/archiveItem";
import { deleteItem } from "../actions/deleteItem";
import { updateFavoriteItem } from "../actions/updateFavoriteItem";
import { updatePrivateItem } from "../actions/updatePrivateItem";
import { getPictureUrl } from "@helpers/picture/getPictureUrl";
import { LikeDislikeButton } from "@components/LikeDislikeButton/LikeDislikeButton";
import { UserAvatar } from "@components/UserAvatar/UserAvatar.jsx";
import { Item } from "@type/itemTypes";
import { ItemCardMenu } from "./ItemCardMenu";

import "./ItemCard.less";

export interface ItemCardProps {
  item: Item;
  showDetailView: (item: Item) => void;
}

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

export const ItemCard: React.FC<ItemCardProps> = ({ item, showDetailView }) => {
  const { t, i18n } = useTranslation();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isFavorited, setIsFavorited] = useState<boolean>(item.favorite);
  const [isPrivate, setIsPrivate] = useState<boolean>(item.private);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingError, setLoadingError] = useState<boolean>(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);

  const isSharedItem = parseInt(item.user.id.toString()) !== userStore.id;
  const hasMissingBrand = item.brand === null;
  const hasMissingCategory = item.category === null;
  const hasMissingColor = !!item.colors && item.colors.length === 0;
  const hasMissingPattern = item.pattern === null;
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
    if (!isVisible) return;
    let cancelled = false;
    const loadImage = async (): Promise<void> => {
      setIsLoading(true);
      setLoadingError(false);
      try {
        const url = await getPictureUrl(item.mediaId, "items", "t");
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
  }, [isVisible, item.mediaId]);

  const openDetail = (): void => {
    showDetailView(item);
  };

  const handleFavoriteToggle = (): void => {
    updateFavoriteItem(item.id, !isFavorited);
    setIsFavorited(!isFavorited);
  };

  const handlePrivateToggle = (): void => {
    itemsStore.setNumberOfPrivateItem(
      itemsStore.numberOfPrivateItem + (isPrivate ? -1 : 1),
    );
    updatePrivateItem(item.id, !isPrivate);
    setIsPrivate(!isPrivate);
  };

  const handleArchive = (restore: boolean): void => {
    archiveItem(item.id, restore)
      .then(() => {
        notification.success({
          message: restore
            ? t("items.restoreSuccess")
            : t("items.archiveSuccess"),
          placement: "bottomRight",
          icon: restore ? (
            <UndoOutlined style={{ color: "green" }} />
          ) : (
            <StopOutlined style={{ color: "green" }} />
          ),
        });
        itemsStore.setIsOutOfDate(true);
      })
      .catch((error) => {
        notification.error({ message: `Error!`, placement: "bottomRight" });
        console.log(error.message);
      });
  };

  const handleDelete = (): void => {
    deleteItem(item.id)
      .then(() => {
        notification.success({
          message: t("items.deletedSuccess"),
          placement: "bottomRight",
          icon: <DeleteOutlined style={{ color: "green" }} />,
        });
        itemsStore.setIsOutOfDate(true);
      })
      .catch((error) => {
        notification.error({ message: `Error!`, placement: "bottomRight" });
        console.log(error.message);
      });
  };

  const missingInfoLabel = [
    hasMissingBrand && "Brand",
    hasMissingCategory && "Category",
    hasMissingColor && "Color",
    hasMissingPattern && "Pattern",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      ref={cardRef}
      className={`itemcard ${item.active ? "" : "itemcard--archived"}`}
      data-testid={`item-card-${item.id}`}
    >
      <div
        className="itemcard__media"
        role="button"
        tabIndex={0}
        onClick={openDetail}
        onKeyDown={(e) => {
          if (e.key === "Enter") openDetail();
        }}
      >
        {loadingError ? (
          <div className="itemcard__mediaError">
            <FileImageOutlined />
            <span>{t("items.pictureNotFound")}</span>
          </div>
        ) : (
          !isLoading &&
          mediaUrl && (
            <img
              className="itemcard__image"
              src={mediaUrl}
              alt={item.title}
              draggable={false}
            />
          )
        )}

        <div className="itemcard__badges">
          {!item.active && (
            <span className="itemcard__badge">
              <StopOutlined /> {t("main.archived")}
            </span>
          )}
          {isPrivate && (
            <Tooltip title={t("main.isPrivate")}>
              <span className="itemcard__badge">
                <EyeInvisibleOutlined />
              </span>
            </Tooltip>
          )}
          {isFavorited && (
            <span className="itemcard__badge itemcard__badge--favorite">
              <HeartFilled />
            </span>
          )}
        </div>

        {hasMissingInfo && !isSharedItem && (
          <Tooltip title={`${t("items.missing")}: ${missingInfoLabel}`}>
            <span className="itemcard__missingInfo">
              <ExclamationOutlined />
            </span>
          </Tooltip>
        )}
      </div>

      <div className="itemcard__meta">
        <div className="itemcard__row">
          <div
            className={`itemcard__title ${item.active ? "" : "striked"}`}
            title={item.title}
            onClick={openDetail}
          >
            {item.title}
          </div>
          {isSharedItem ? (
            <Tooltip placement="bottom" title={item.user.userName}>
              <div className="itemcard__owner">
                <UserAvatar user={item.user} page="items" />
              </div>
            </Tooltip>
          ) : (
            <ItemCardMenu
              isActive={item.active}
              isFavorited={isFavorited}
              isPrivate={isPrivate}
              onFavoriteToggle={handleFavoriteToggle}
              onPrivateToggle={handlePrivateToggle}
              onArchive={handleArchive}
              onDelete={handleDelete}
            />
          )}
        </div>
        <div className="itemcard__row">
          <div className="itemcard__date">
            {formatDate(item.createdAt, i18n.language)}
          </div>
          {item.active && !isPrivate && (
            <div className="itemcard__likes">
              <LikeDislikeButton
                id={item.id}
                mediaId={item.mediaId}
                arrayLikes={item.likes}
                arrayDislikes={item.dislikes}
                type="item"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
