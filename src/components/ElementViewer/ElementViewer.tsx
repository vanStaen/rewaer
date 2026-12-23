import React, { useCallback, useEffect, useRef, useState } from "react";
import { Spin, Tooltip } from "antd";
import { FlagOutlined, RetweetOutlined, SkinOutlined } from "@ant-design/icons";
import { runInAction } from "mobx";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import { Link, To } from "react-router-dom";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { useReportContent } from "@hooks/useReportContent";
import { isFeatureHidden } from "@helpers/features";
import { userStore } from "@stores/userStore/userStore.js";
import { LikeDislikeButton } from "@components/LikeDislikeButton/LikeDislikeButton";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";
import {
  DEFAULT_RATIO,
  MediaViewer,
} from "@components/MediaViewer/MediaViewer";
import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";
import {
  getCategoryLabel,
  getColorsLabel,
  getPatternLabel,
  Language,
} from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  getLookCategoryLabel,
  getSeasonLabel,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import type {
  ElementTab,
  ProfileElement,
} from "@pages/Profile/ProfileGallery/ProfileGallery";
import { WardrobeLinks } from "./WardrobeLinks";
import { InspirationLinks, useVisibleMoodboard } from "./InspirationLinks";
import { useSavedLooks } from "./useSavedLooks";

import "./ElementViewer.less";

import { getProfilePath } from "@helpers/routes";
interface ElementSlideProps {
  element: ProfileElement;
  bucket: ElementTab;
  /** Only load the picture (the next or previous one), not show it */
  preload?: boolean;
  /** The picture is loaded: its width / height */
  onRatio?: (ratio: number) => void;
}

/** The big picture of a look or an item, in the viewer */
const ElementSlide: React.FC<ElementSlideProps> = ({
  element,
  bucket,
  preload = false,
  onRatio,
}) => {
  const { t } = useTranslation();
  // A look made of wardrobe items has no picture of its own
  const isPatchwork = !element.mediaId && !!element.itemMediaIds?.length;
  const [mediaUrl, isLoading] = useMediaUrl(
    isPatchwork ? null : element.mediaId,
    bucket,
    "m",
  );
  const alt = element.title || t("profile.untitled");

  if (preload) return null;
  if (isPatchwork) {
    return (
      <div
        className="inspirationViewer__placeholder"
        data-testid="element-slide"
      >
        <LookPatchwork mediaIds={element.itemMediaIds} size="m" alt={alt} />
      </div>
    );
  }
  if (mediaUrl) {
    return (
      <img
        src={mediaUrl}
        alt={alt}
        className="inspirationViewer__image"
        draggable={false}
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          if (naturalWidth && naturalHeight) {
            onRatio?.(naturalWidth / naturalHeight);
          }
        }}
        data-testid="element-slide"
      />
    );
  }
  return (
    <div className="inspirationViewer__placeholder" data-testid="element-slide">
      {isLoading ? (
        <Spin />
      ) : (
        <SkinOutlined className="inspirationViewer__placeholderIcon" />
      )}
    </div>
  );
};

/** Preloads the picture of the next or previous look or item */
const ElementPreload: React.FC<{
  element: ProfileElement;
  bucket: ElementTab;
}> = ({ element, bucket }) => {
  useMediaUrl(element.mediaId, bucket, "m");
  return null;
};

export interface ElementOwner {
  userName: string;
  id?: number | string | null;
  avatar?: string | null;
}

interface ElementViewerProps {
  /** The looks or items to browse, in the order of the page */
  elements: ProfileElement[];
  bucket: ElementTab;
  /** The look or item shown */
  activeId: ProfileElement["id"];
  /** Total number of looks or items, when not all are loaded yet */
  total?: number;
  /** Whose looks or items they are */
  owner: ElementOwner;
  language: Language;
  /** Logged-in users can like and dislike the look or item */
  canLike: boolean;
  /**
   * Logged-in users can save the looks (the ones with a picture) on their
   * own moodboard
   */
  canSave?: boolean;
  /**
   * Where the items of a look, or the looks of an item, lead. Without it,
   * they are not shown.
   */
  linkTo?: (bucket: ElementTab, id: ProfileElement["id"]) => To;
  /** Another look or item is shown (arrows, keys or swipe) */
  onActiveChange: (id: ProfileElement["id"]) => void;
  /** The last loaded one is shown: load the next ones */
  onReachEnd?: () => void;
  onClose: () => void;
}

/**
 * A look or an item of another user opened full screen, like an
 * inspiration of the moodboard: the picture, who it belongs to, its title,
 * likes and data, and the items of the look (or the looks of the item and
 * the inspirations of the moodboard it is linked to). No comments; a look
 * with a picture can be saved on one's own moodboard.
 */
export const ElementViewer: React.FC<ElementViewerProps> = observer(
  ({
    elements,
    bucket,
    activeId,
    total,
    owner,
    language,
    canLike,
    canSave: canSaveLooks = false,
    linkTo,
    onActiveChange,
    onReachEnd,
    onClose,
  }) => {
    const { t } = useTranslation();
    // Looks are saved on one's own moodboard: not when it is hidden
    const canSave = canSaveLooks && !isFeatureHidden("moodboard");
    // The moodboard of the owner, for the inspirations linked to the items
    const moodboard = useVisibleMoodboard(
      owner.userName,
      Boolean(linkTo) && bucket === "items",
    );
    // The looks already saved on one's own moodboard
    const savedLooks = useSavedLooks(canSave && bucket === "looks");
    const { openReport, reportModal } = useReportContent();
    // Width / height of the pictures: the post takes the shape of the picture
    const [ratios, setRatios] = useState<Record<string, number>>({});
    const index = Math.max(
      0,
      elements.findIndex((e) => String(e.id) === String(activeId)),
    );
    const active = elements[index];
    const previous = elements[index - 1];
    const next = elements[index + 1];
    const count = Math.max(total ?? 0, elements.length);
    const isLast = index === elements.length - 1;

    // Asked once per number of loaded ones, whatever the parent renders
    const reachEnd = useRef(onReachEnd);
    reachEnd.current = onReachEnd;
    useEffect(() => {
      if (isLast && elements.length < count) reachEnd.current?.();
    }, [isLast, elements.length, count]);

    const goToPrevious = useCallback(() => {
      if (previous) onActiveChange(previous.id);
    }, [previous, onActiveChange]);
    const goToNext = useCallback(() => {
      if (next) onActiveChange(next.id);
    }, [next, onActiveChange]);

    if (!active) return null;

    const isLook = bucket === "looks";
    const title = active.title?.trim() || t("profile.untitled");
    const details = (
      isLook
        ? [
            getLookCategoryLabel(active.category, language),
            getSeasonLabel(active.season, language),
          ]
        : [
            getCategoryLabel(active.category, null, language),
            active.brand?.trim(),
            getColorsLabel(active.colors, language),
            getPatternLabel(active.pattern, language),
          ]
    ).filter(Boolean) as string[];
    // A look made of items has no picture of its own to save
    const canSaveActive = canSave && isLook && Boolean(active.mediaId);
    const isSaved = canSaveActive && savedLooks.isSaved(active.id);
    const repostCount = savedLooks.repostCount(active.id, active.repostCount);
    const saveLabel = isSaved
      ? t("elementViewer.lookSaved")
      : t("elementViewer.saveLook");
    // Logged-in users can report the looks and items of others
    const canReport =
      canLike &&
      owner.userName !== userStore.userName &&
      String(owner.id ?? "") !== String(userStore.id);
    const reportLabel = t("report.reportContent");
    const ratio =
      ratios[String(active.id)] ??
      // The patchwork of a look is square
      (!active.mediaId && active.itemMediaIds?.length ? 1 : DEFAULT_RATIO);

    return (
      <MediaViewer
        index={index}
        total={count}
        onPrevious={previous ? goToPrevious : undefined}
        onNext={next ? goToNext : undefined}
        onClose={onClose}
        ratio={ratio}
        labels={{
          dialog: t(
            isLook ? "elementViewer.openLook" : "elementViewer.openItem",
          ),
          previous: t(
            isLook
              ? "elementViewer.previousLook"
              : "elementViewer.previousItem",
          ),
          next: t(isLook ? "elementViewer.nextLook" : "elementViewer.nextItem"),
        }}
        testId="element-viewer"
        mediaClassName={isLook ? undefined : "elementViewer__media--item"}
        media={
          <>
            <ElementSlide
              key={`${active.id}-${active.mediaId}`}
              element={active}
              bucket={bucket}
              onRatio={(value) =>
                setRatios((prev) => ({ ...prev, [String(active.id)]: value }))
              }
            />
            {previous && <ElementPreload element={previous} bucket={bucket} />}
            {next && <ElementPreload element={next} bucket={bucket} />}
          </>
        }
        panel={
          <aside className="inspirationPanel" aria-label={title}>
            <div className="inspirationPanel__scroll">
              <div className="inspirationPanel__entry inspirationPanel__entry--caption">
                <FriendAvatar
                  friend={{
                    id: owner.id ?? "",
                    userName: owner.userName || "?",
                    avatar: owner.avatar,
                  }}
                  size={32}
                />
                <div className="inspirationPanel__entryBody">
                  <p
                    className="inspirationPanel__entryText"
                    data-testid="element-viewer-title"
                  >
                    <Link
                      to={getProfilePath(owner.userName)}
                      className="inspirationPanel__name"
                    >
                      {owner.userName}
                    </Link>{" "}
                    {title}
                  </p>
                </div>
              </div>
            </div>
            {linkTo && (
              <WardrobeLinks
                key={`${bucket}-${active.id}`}
                element={active}
                bucket={bucket}
                userName={owner.userName}
                linkTo={linkTo}
              />
            )}
            {linkTo && !isLook && (
              <InspirationLinks
                inspirations={moodboard}
                itemId={active.id}
                userName={owner.userName}
              />
            )}
            <section
              className="inspirationPanel__details"
              data-testid="element-viewer-details"
            >
              <div
                className="inspirationPanel__actions elementViewer__likes"
                data-testid="element-viewer-likes"
              >
                <LikeDislikeButton
                  key={active.id}
                  readOnly={!canLike}
                  id={active.id}
                  mediaId={active.mediaId}
                  arrayLikes={active.likes}
                  arrayDislikes={active.dislikes}
                  type={isLook ? "look" : "item"}
                  onChange={({ likes, dislikes }) =>
                    runInAction(() => {
                      active.likes = likes;
                      active.dislikes = dislikes;
                    })
                  }
                />
                {canSaveActive && (
                  <Tooltip title={saveLabel}>
                    <button
                      type="button"
                      className={`elementViewer__repost${
                        isSaved ? " elementViewer__repost--done" : ""
                      }`}
                      onClick={() => savedLooks.save(active.id)}
                      disabled={isSaved || savedLooks.isBusy(active.id)}
                      aria-label={saveLabel}
                      aria-pressed={isSaved}
                      data-testid="element-viewer-save"
                    >
                      <RetweetOutlined />
                      <span
                        className="elementViewer__repostCount"
                        data-testid="element-viewer-repost-count"
                      >
                        {repostCount}
                      </span>
                    </button>
                  </Tooltip>
                )}
                {canReport && (
                  <Tooltip title={reportLabel}>
                    <button
                      type="button"
                      className="elementViewer__report"
                      onClick={() =>
                        openReport({
                          userId: owner.id,
                          userName: owner.userName,
                          element: {
                            type: isLook ? "look" : "item",
                            id: active.id,
                          },
                        })
                      }
                      aria-label={reportLabel}
                      data-testid="element-viewer-report"
                    >
                      <FlagOutlined />
                    </button>
                  </Tooltip>
                )}
              </div>
              {details.map((detail) => (
                <p key={detail} className="inspirationPanel__sender">
                  {detail}
                </p>
              ))}
            </section>
            {reportModal}
          </aside>
        }
      />
    );
  },
);
