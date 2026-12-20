import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Pagination, Spin, Tooltip } from "antd";
import {
  BulbOutlined,
  CameraOutlined,
  EyeInvisibleOutlined,
  FullscreenOutlined,
  SkinOutlined,
} from "@ant-design/icons";
import { runInAction } from "mobx";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";
import { LikeDislikeButton } from "@components/LikeDislikeButton/LikeDislikeButton";
import { pageStore } from "@stores/pageStore/pageStore";
import { userStore } from "@stores/userStore/userStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import {
  ElementOwner,
  ElementViewer,
} from "@components/ElementViewer/ElementViewer";
import { Inspiration } from "@type/inspirationTypes";
import {
  getItemPath,
  getLookPath,
  getUserItemsPath,
  getUserLooksPath,
  getUserMoodboardPath,
} from "@helpers/routes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { InspirationCard } from "@pages/Moodboard/InspirationCard/InspirationCard";
import { useUserMoodboard } from "@pages/Moodboard/UserMoodboard/useUserMoodboard";
import { PublicInspirationViewer } from "@pages/Moodboard/UserMoodboard/PublicInspirationViewer";
import { useViewerParam } from "@pages/Moodboard/InspirationViewer/useViewerParam";

import {
  GalleryPlaceholders,
  MIN_ELEMENT_SLOTS,
  MIN_INSPIRATION_SLOTS,
  getPlaceholderCount,
} from "./GalleryPlaceholders";
import { useColumnCount } from "./useColumnCount";

import "@pages/Moodboard/Moodboard.less";
import "./ProfileGallery.less";

export interface ProfileElement {
  id: number | string;
  title?: string | null;
  mediaId?: string | null;
  itemMediaIds?: string[] | null;
  likes?: number[] | null;
  dislikes?: number[] | null;
  /** Only sent to friends the owner shows their private ones to */
  private?: boolean | null;
  /** A look: number of moodboards it was reposted on */
  repostCount?: number | null;
  /** Data shown in the viewer, when the API sends them */
  category?: string | null;
  season?: string | null;
  brand?: string | null;
  colors?: string[] | null;
  pattern?: string | null;
}

type Tab = "looks" | "items" | "moodboard";
/** The tabs of looks and items: also the S3 buckets of their pictures */
export type ElementTab = Exclude<Tab, "moodboard">;

/** Number of looks or items shown per page */
export const PAGE_SIZE = 12;

/** The URL parameter of the look or item open in the viewer */
export const VIEWER_PARAM: Record<ElementTab, string> = {
  looks: "look",
  items: "item",
};

/** Below this width, antd hides the page numbers: show "3 / 11" instead */
const SIMPLE_PAGINATION_MAX_WIDTH = 576;

interface ElementPictureProps {
  element: ProfileElement;
  bucket: ElementTab;
}

const ElementPicture: React.FC<ElementPictureProps> = ({ element, bucket }) => {
  const [mediaUrl, isLoading, error] = useMediaUrl(
    element.mediaId,
    bucket,
    "t",
  );
  const alt = element.title ?? "";

  if (!element.mediaId && element.itemMediaIds?.length) {
    return (
      <div className="profileGallery__picture">
        <LookPatchwork mediaIds={element.itemMediaIds} size="t" alt={alt} />
      </div>
    );
  }

  return (
    <div className="profileGallery__picture">
      {isLoading ? (
        <Spin size="small" />
      ) : mediaUrl && !error ? (
        <img
          className="profileGallery__image"
          src={mediaUrl}
          alt={alt}
          draggable={false}
          loading="lazy"
        />
      ) : (
        <SkinOutlined className="profileGallery__fallback" />
      )}
    </div>
  );
};

interface ElementCardProps {
  element: ProfileElement;
  bucket: ElementTab;
  /** Page the card leads to */
  to: string | null;
  /** Without link, a click on the picture opens it in the viewer */
  onOpen?: (element: ProfileElement) => void;
  /** Logged-in users can like and dislike the look or item */
  canLike: boolean;
}

export const ElementCard: React.FC<ElementCardProps> = observer(
  ({ element, bucket, to, onOpen, canLike }) => {
    const { t } = useTranslation();
    const isPrivate = Boolean(element.private);
    const picture = (
      <div className="profileGallery__pictureWrapper">
        <ElementPicture element={element} bucket={bucket} />
        {isPrivate && (
          <span
            className="profileGallery__privateBadge"
            data-testid="profileCard-private"
          >
            <EyeInvisibleOutlined /> {t("main.private")}
          </span>
        )}
      </div>
    );
    const title = element.title || t("profile.untitled");
    const label = isPrivate ? `${title} (${t("main.private")})` : title;

    return (
      <div
        className={[
          "profileGallery__card",
          to || onOpen ? "" : "profileGallery__card--static",
        ]
          .filter(Boolean)
          .join(" ")}
        data-testid="profileCard"
      >
        {to ? (
          <Link to={to} className="profileGallery__cardLink" aria-label={label}>
            {picture}
          </Link>
        ) : onOpen ? (
          <button
            type="button"
            className="profileGallery__cardLink profileGallery__cardButton"
            onClick={() => onOpen(element)}
            aria-label={label}
            data-testid="profileCard-open"
          >
            {picture}
          </button>
        ) : (
          picture
        )}
        <div className="profileGallery__cardBody">
          <div className="profileGallery__cardTitle">{title}</div>
          {canLike && (
            <div className="profileGallery__likes">
              <LikeDislikeButton
                // Liked in the viewer: show the new counts
                key={`${element.likes ?? ""}|${element.dislikes ?? ""}`}
                id={element.id}
                mediaId={element.mediaId}
                arrayLikes={element.likes}
                arrayDislikes={element.dislikes}
                type={bucket === "looks" ? "look" : "item"}
                onChange={({ likes, dislikes }) =>
                  runInAction(() => {
                    element.likes = likes;
                    element.dislikes = dislikes;
                  })
                }
              />
            </div>
          )}
        </div>
      </div>
    );
  },
);

interface ProfileGalleryProps {
  /** The looks and items loaded so far, newest first */
  looks: ProfileElement[];
  items: ProfileElement[];
  /**
   * Total number of looks and items, when only the first ones are loaded:
   * the pages beyond them are asked for with onLoadElements
   */
  looksCount?: number;
  itemsCount?: number;
  /** Loads the looks or items until `upTo` of them are there */
  onLoadElements?: (tab: ElementTab, upTo: number) => void;
  /** Loading looks or items failed */
  elementsError?: Partial<Record<ElementTab, unknown>>;
  /** Own looks and items link to their page */
  isMe: boolean;
  canLike: boolean;
  /**
   * User name of the user: their public moodboard is shown in its own tab
   * (logged-in users only)
   */
  moodboardOf?: string | null;
  /** Language the dates of the inspirations are written in */
  language?: Language;
  /**
   * User name of the user: a button opens the current tab on its own full
   * page (/looks/:userName, /items/:userName or /moodboard/:userName)
   */
  fullPageOf?: string | null;
  /** Extra control shown at the right end of the toolbar */
  toolbarExtra?: React.ReactNode;
  /**
   * The user, when it is not oneself: their looks and items open in a
   * viewer (?look=<id>, ?item=<id>)
   */
  owner?: ElementOwner | null;
}

const FULL_PAGE_PATH: Record<Tab, (userName: string) => string> = {
  looks: getUserLooksPath,
  items: getUserItemsPath,
  moodboard: getUserMoodboardPath,
};

/** Public looks, items and moodboard of a user, one tab each */
export const ProfileGallery: React.FC<ProfileGalleryProps> = observer(
  ({
    looks,
    items,
    looksCount,
    itemsCount,
    onLoadElements,
    elementsError = {},
    isMe,
    canLike,
    moodboardOf,
    language = "en",
    fullPageOf,
    toolbarExtra,
    owner,
  }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const viewer = useViewerParam();
    const lookViewer = useViewerParam(VIEWER_PARAM.looks);
    const itemViewer = useViewerParam(VIEWER_PARAM.items);
    const elementViewers = { looks: lookViewer, items: itemViewer };
    const canOpen = !isMe && Boolean(owner);
    // A link to an inspiration, a look or an item opens its tab
    const [tab, setTab] = useState<Tab>(
      moodboardOf && viewer.openId
        ? "moodboard"
        : canOpen && itemViewer.openId
          ? "items"
          : "looks",
    );
    // Each tab remembers its own page
    const [pages, setPages] = useState<Record<Tab, number>>({
      looks: 1,
      items: 1,
      moodboard: 1,
    });
    // A look or item opened from the viewer (an item of a look…) shows
    // in its tab
    useEffect(() => {
      if (canOpen && lookViewer.openId) setTab("looks");
    }, [canOpen, lookViewer.openId]);
    useEffect(() => {
      if (canOpen && itemViewer.openId) setTab("items");
    }, [canOpen, itemViewer.openId]);
    /**
     * Where the items of a look, or the looks of an item, lead: opened
     * here when they are loaded, else on the full page (logged-in only)
     */
    const linkTo = fullPageOf
      ? (bucket: ElementTab, id: ProfileElement["id"]) => {
          const search = `?${VIEWER_PARAM[bucket]}=${encodeURIComponent(
            String(id),
          )}`;
          const loaded = (bucket === "looks" ? looks : items).some(
            (e) => String(e.id) === String(id),
          );
          return loaded
            ? { search }
            : { pathname: FULL_PAGE_PATH[bucket](fullPageOf), search };
        }
      : undefined;
    const moodboard = useUserMoodboard(moodboardOf ?? "", Boolean(moodboardOf));
    const galleryRef = useRef<HTMLElement>(null);
    // Placeholders fill the first row: as many columns as the grid shows
    const [gridRef, columns] = useColumnCount();

    const looksTotal = Math.max(looksCount ?? 0, looks.length);
    const itemsTotal = Math.max(itemsCount ?? 0, items.length);

    const tabs: { key: Tab; icon: React.ReactNode; count: number }[] = [
      { key: "looks", icon: <CameraOutlined />, count: looksTotal },
      { key: "items", icon: <SkinOutlined />, count: itemsTotal },
    ];
    if (moodboardOf) {
      tabs.push({
        key: "moodboard",
        icon: <BulbOutlined />,
        count: moodboard.inspirations.length,
      });
    }
    const elements: { id: number | string }[] =
      tab === "looks"
        ? looks
        : tab === "items"
          ? items
          : moodboard.inspirations;
    const total =
      tab === "looks"
        ? looksTotal
        : tab === "items"
          ? itemsTotal
          : elements.length;
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = Math.min(pages[tab], pageCount);
    const visibleElements = elements.slice(
      (page - 1) * PAGE_SIZE,
      page * PAGE_SIZE,
    );
    // The looks or items of the page are not all loaded yet
    const isPageMissing =
      tab !== "moodboard" &&
      elements.length < Math.min(page * PAGE_SIZE, total);
    const elementTab = tab === "moodboard" ? null : tab;
    const slots =
      columns ??
      (tab === "moodboard" ? MIN_INSPIRATION_SLOTS : MIN_ELEMENT_SLOTS);
    const placeholderCount = getPlaceholderCount(total, slots);
    const pageError = elementTab ? elementsError[elementTab] : null;

    useEffect(() => {
      if (elementTab && isPageMissing && !pageError) {
        onLoadElements?.(elementTab, page * PAGE_SIZE);
      }
    }, [elementTab, isPageMissing, page, pageError, onLoadElements]);

    const changePage = (newPage: number) => {
      setPages((previous) => ({ ...previous, [tab]: newPage }));
      // Bring the top of the gallery back into view
      const top = galleryRef.current?.getBoundingClientRect().top;
      if (top !== undefined && top < 0) {
        galleryRef.current?.scrollIntoView?.({ behavior: "smooth" });
      }
    };

    // Shown above and under the gallery
    const pagination = total > PAGE_SIZE && (
      <Pagination
        className="profileGallery__pagination"
        current={page}
        pageSize={PAGE_SIZE}
        total={total}
        onChange={changePage}
        showSizeChanger={false}
        showLessItems
        simple={
          (pageStore.windowInnerWidth ?? Infinity) <=
          SIMPLE_PAGINATION_MAX_WIDTH
        }
        size="small"
      />
    );

    return (
      <section className="profileGallery" ref={galleryRef}>
        <div className="profileGallery__toolbar">
          <div className="profileGallery__tabs" role="tablist">
            {tabs.map(({ key, icon, count }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`profileGallery__tab ${
                  tab === key ? "profileGallery__tab--active" : ""
                }`.trim()}
                onClick={() => setTab(key)}
                data-testid={`profile-tab-${key}`}
                title={t(`profile.${key}`)}
              >
                <span className="profileGallery__tabIcon">{icon}</span>
                <span className="profileGallery__tabLabel">
                  {t(`profile.${key}`)}
                </span>
                {!(key === "moodboard" && moodboard.isLoading) && (
                  <span className="profileGallery__tabCount">{count}</span>
                )}
              </button>
            ))}
          </div>
          {(pagination || fullPageOf || toolbarExtra) && (
            <div className="profileGallery__toolbarEnd">
              {pagination}
              {fullPageOf && (
                <Tooltip title={t(`profile.openFullPage.${tab}`)}>
                  <Button
                    className="profileGallery__fullPage"
                    type="text"
                    icon={<FullscreenOutlined />}
                    onClick={() => navigate(FULL_PAGE_PATH[tab](fullPageOf))}
                    aria-label={t(`profile.openFullPage.${tab}`)}
                    data-testid="profile-full-page"
                  />
                </Tooltip>
              )}
              {toolbarExtra}
            </div>
          )}
        </div>

        {tab === "moodboard" ? (
          moodboard.isLoading ? (
            <div className="profileGallery__empty">
              <Spin />
            </div>
          ) : moodboard.error ? (
            <ErrorState
              error={moodboard.error}
              onRetry={moodboard.load}
              fullPage={false}
            />
          ) : elements.length === 0 ? (
            <div className="profileGallery__emptyGallery">
              <div
                className="moodboard__grid profileGallery__moodboard"
                ref={gridRef}
              >
                <GalleryPlaceholders
                  count={placeholderCount}
                  variant="inspiration"
                />
              </div>
              <div className="profileGallery__emptyMessage">
                <BulbOutlined />
                <p>{t("profile.noPublicInspirations")}</p>
              </div>
            </div>
          ) : (
            <div
              className="moodboard__grid profileGallery__moodboard"
              data-testid="profile-moodboard"
              ref={gridRef}
            >
              {(visibleElements as Inspiration[]).map((inspiration) => (
                <InspirationCard
                  key={`moodboard-${inspiration.id}`}
                  inspiration={inspiration}
                  language={language}
                  isBusy={moodboard.busyId === inspiration.id}
                  // One can't repost one's own inspirations
                  onRepost={isMe ? undefined : moodboard.repost}
                  viewerId={userStore.id}
                  onOpen={viewer.open}
                />
              ))}
              <GalleryPlaceholders
                count={placeholderCount}
                variant="inspiration"
              />
            </div>
          )
        ) : elementTab && pageError && isPageMissing ? (
          <ErrorState
            error={pageError}
            onRetry={() => onLoadElements?.(elementTab, page * PAGE_SIZE)}
            fullPage={false}
          />
        ) : isPageMissing ? (
          <div
            className="profileGallery__empty"
            data-testid="profile-page-loading"
          >
            <Spin />
          </div>
        ) : total === 0 ? (
          <div className="profileGallery__emptyGallery">
            <div className="profileGallery__grid" ref={gridRef}>
              <GalleryPlaceholders count={placeholderCount} variant="element" />
            </div>
            <div className="profileGallery__emptyMessage">
              {tab === "looks" ? <CameraOutlined /> : <SkinOutlined />}
              <p>
                {tab === "looks"
                  ? t("profile.noPublicLooks")
                  : t("profile.noPublicItems")}
              </p>
            </div>
          </div>
        ) : (
          <div className="profileGallery__grid" ref={gridRef}>
            {(visibleElements as ProfileElement[]).map((element) => (
              <ElementCard
                key={`${tab}-${element.id}`}
                element={element}
                bucket={tab}
                to={
                  isMe
                    ? tab === "looks"
                      ? getLookPath(element.id)
                      : getItemPath(element.id)
                    : null
                }
                onOpen={canOpen ? elementViewers[tab].open : undefined}
                canLike={canLike}
              />
            ))}
            <GalleryPlaceholders count={placeholderCount} variant="element" />
          </div>
        )}
        {pagination && (
          <div className="profileGallery__footer">{pagination}</div>
        )}
        {canOpen &&
          owner &&
          (["looks", "items"] as ElementTab[]).map((kind) => {
            const kindViewer = elementViewers[kind];
            const kindElements = kind === "looks" ? looks : items;
            if (
              !kindViewer.openId ||
              !kindElements.some((e) => String(e.id) === kindViewer.openId)
            ) {
              return null;
            }
            return (
              <ElementViewer
                key={kind}
                elements={kindElements}
                bucket={kind}
                activeId={kindViewer.openId}
                total={kind === "looks" ? looksTotal : itemsTotal}
                owner={owner}
                language={language}
                canLike={canLike}
                canSave={canLike}
                linkTo={linkTo}
                onActiveChange={(id) => {
                  kindViewer.show(id);
                  // Keep the page of the gallery on the one shown
                  const position = kindElements.findIndex(
                    (e) => String(e.id) === String(id),
                  );
                  if (position >= 0) {
                    setPages((previous) => ({
                      ...previous,
                      [kind]: Math.floor(position / PAGE_SIZE) + 1,
                    }));
                  }
                }}
                onReachEnd={() =>
                  onLoadElements?.(kind, kindElements.length + PAGE_SIZE)
                }
                onClose={kindViewer.close}
              />
            );
          })}
        {moodboardOf && (
          <PublicInspirationViewer
            inspirations={moodboard.inspirations}
            isLoading={moodboard.isLoading}
            viewer={viewer}
            onCommentCountChange={moodboard.setCommentCount}
          />
        )}
      </section>
    );
  },
);
