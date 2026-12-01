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

import { userStore } from "@stores/userStore/userStore.js";
import { getPictureUrl } from "@helpers/picture/getPictureUrl";
import { LikeDislikeButton } from "@components/LikeDislikeButton/LikeDislikeButton";
import { UserAvatar } from "@components/UserAvatar/UserAvatar.jsx";
import { WardrobeCardMenu } from "./WardrobeCardMenu";
import {
  WardrobeCardActions,
  WardrobeElement,
  WardrobePage,
} from "./wardrobeTypes";

import "./WardrobeCard.less";

export interface WardrobeCardProps<T extends WardrobeElement> {
  element: T;
  page: WardrobePage;
  actions: WardrobeCardActions;
  showDetailView: (element: T) => void;
  /** Labels of the mandatory fields missing on this element */
  missingInfo?: string[];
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

export const WardrobeCard = <T extends WardrobeElement>({
  element,
  page,
  actions,
  showDetailView,
  missingInfo = [],
}: WardrobeCardProps<T>): React.ReactElement => {
  const { t, i18n } = useTranslation();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isFavorited, setIsFavorited] = useState<boolean>(element.favorite);
  const [isPrivate, setIsPrivate] = useState<boolean>(element.private);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingError, setLoadingError] = useState<boolean>(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);

  const isShared = parseInt(element.user.id.toString()) !== userStore.id;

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
        const url = await getPictureUrl(element.mediaId, page, "t");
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
  }, [isVisible, element.mediaId, page]);

  const openDetail = (): void => {
    showDetailView(element);
  };

  const handleFavoriteToggle = (): void => {
    actions.updateFavorite(element.id, !isFavorited);
    setIsFavorited(!isFavorited);
  };

  const handlePrivateToggle = (): void => {
    actions.onPrivateCountChange(isPrivate ? -1 : 1);
    actions.updatePrivate(element.id, !isPrivate);
    setIsPrivate(!isPrivate);
  };

  const handleArchive = (restore: boolean): void => {
    actions
      .archive(element.id, restore)
      .then(() => {
        notification.success({
          message: restore
            ? t(`${page}.restoreSuccess`)
            : t(`${page}.archiveSuccess`),
          placement: "bottomRight",
          icon: restore ? (
            <UndoOutlined style={{ color: "green" }} />
          ) : (
            <StopOutlined style={{ color: "green" }} />
          ),
        });
        actions.onChanged();
      })
      .catch((error) => {
        notification.error({ message: `Error!`, placement: "bottomRight" });
        console.log(error.message);
      });
  };

  const handleDelete = (): void => {
    actions
      .remove(element.id)
      .then(() => {
        notification.success({
          message: t(`${page}.deletedSuccess`),
          placement: "bottomRight",
          icon: <DeleteOutlined style={{ color: "green" }} />,
        });
        actions.onChanged();
      })
      .catch((error) => {
        notification.error({ message: `Error!`, placement: "bottomRight" });
        console.log(error.message);
      });
  };

  return (
    <div
      ref={cardRef}
      className={`wardrobecard ${element.active ? "" : "wardrobecard--archived"}`}
      data-testid={`wardrobe-card-${element.id}`}
    >
      <div
        className="wardrobecard__media"
        role="button"
        tabIndex={0}
        onClick={openDetail}
        onKeyDown={(e) => {
          if (e.key === "Enter") openDetail();
        }}
      >
        {loadingError ? (
          <div className="wardrobecard__mediaError">
            <FileImageOutlined />
            <span>{t("main.pictureNotFound")}</span>
          </div>
        ) : (
          !isLoading &&
          mediaUrl && (
            <img
              className="wardrobecard__image"
              src={mediaUrl}
              alt={element.title}
              draggable={false}
            />
          )
        )}

        <div className="wardrobecard__badges">
          {!element.active && (
            <span className="wardrobecard__badge">
              <StopOutlined /> {t("main.archived")}
            </span>
          )}
          {isPrivate && (
            <Tooltip title={t("main.isPrivate")}>
              <span className="wardrobecard__badge">
                <EyeInvisibleOutlined />
              </span>
            </Tooltip>
          )}
          {isFavorited && (
            <span className="wardrobecard__badge wardrobecard__badge--favorite">
              <HeartFilled />
            </span>
          )}
        </div>

        {missingInfo.length > 0 && !isShared && (
          <Tooltip title={`${t("main.missing")}: ${missingInfo.join(", ")}`}>
            <span className="wardrobecard__missingInfo">
              <ExclamationOutlined />
            </span>
          </Tooltip>
        )}
      </div>

      <div className="wardrobecard__meta">
        <div className="wardrobecard__row">
          <div
            className={`wardrobecard__title ${element.active ? "" : "striked"}`}
            title={element.title}
            onClick={openDetail}
          >
            {element.title}
          </div>
          {isShared ? (
            <Tooltip placement="bottom" title={element.user.userName}>
              <div className="wardrobecard__owner">
                <UserAvatar user={element.user} page={page} />
              </div>
            </Tooltip>
          ) : (
            <WardrobeCardMenu
              page={page}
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
        <div className="wardrobecard__row">
          <div className="wardrobecard__date">
            {formatDate(element.createdAt, i18n.language)}
          </div>
          {element.active && !isPrivate && (
            <div className="wardrobecard__likes">
              <LikeDislikeButton
                id={element.id}
                mediaId={element.mediaId}
                arrayLikes={element.likes}
                arrayDislikes={element.dislikes}
                type={page === "items" ? "item" : "look"}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
