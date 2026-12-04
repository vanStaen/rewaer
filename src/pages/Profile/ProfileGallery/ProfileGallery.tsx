import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Pagination, Spin } from "antd";
import { CameraOutlined, SkinOutlined } from "@ant-design/icons";
import { runInAction } from "mobx";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";
import { LikeDislikeButton } from "@components/LikeDislikeButton/LikeDislikeButton";
import { pageStore } from "@stores/pageStore/pageStore";
import { getItemPath, getLookPath } from "@helpers/routes";

import "./ProfileGallery.less";

export interface ProfileElement {
  id: number | string;
  title?: string | null;
  mediaId?: string | null;
  itemMediaIds?: string[] | null;
  likes?: number[] | null;
  dislikes?: number[] | null;
}

type Tab = "looks" | "items";

/** Number of looks or items shown per page */
export const PAGE_SIZE = 12;

/** Below this width, antd hides the page numbers: show "3 / 11" instead */
const SIMPLE_PAGINATION_MAX_WIDTH = 576;

interface ElementPictureProps {
  element: ProfileElement;
  bucket: Tab;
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
  bucket: Tab;
  /** Page the card leads to. Without link, the card is not clickable. */
  to: string | null;
  /** Logged-in users can like and dislike the look or item */
  canLike: boolean;
}

const ElementCard: React.FC<ElementCardProps> = ({
  element,
  bucket,
  to,
  canLike,
}) => {
  const { t } = useTranslation();
  const picture = <ElementPicture element={element} bucket={bucket} />;
  const title = element.title || t("profile.untitled");

  return (
    <div
      className={`profileGallery__card ${
        to ? "" : "profileGallery__card--static"
      }`.trim()}
      data-testid="profileCard"
    >
      {to ? (
        <Link to={to} className="profileGallery__cardLink" aria-label={title}>
          {picture}
        </Link>
      ) : (
        picture
      )}
      <div className="profileGallery__cardBody">
        <div className="profileGallery__cardTitle">{title}</div>
        {canLike && (
          <div className="profileGallery__likes">
            <LikeDislikeButton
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
};

interface ProfileGalleryProps {
  looks: ProfileElement[];
  items: ProfileElement[];
  /** Own looks and items link to their page */
  isMe: boolean;
  canLike: boolean;
}

/** Public looks and items of a user, one tab each */
export const ProfileGallery: React.FC<ProfileGalleryProps> = observer(
  ({ looks, items, isMe, canLike }) => {
    const { t } = useTranslation();
    const [tab, setTab] = useState<Tab>("looks");
    // Each tab remembers its own page
    const [pages, setPages] = useState<Record<Tab, number>>({
      looks: 1,
      items: 1,
    });
    const galleryRef = useRef<HTMLElement>(null);

    const tabs: { key: Tab; icon: React.ReactNode; count: number }[] = [
      { key: "looks", icon: <CameraOutlined />, count: looks.length },
      { key: "items", icon: <SkinOutlined />, count: items.length },
    ];
    const elements = tab === "looks" ? looks : items;
    const pageCount = Math.max(1, Math.ceil(elements.length / PAGE_SIZE));
    const page = Math.min(pages[tab], pageCount);
    const visibleElements = elements.slice(
      (page - 1) * PAGE_SIZE,
      page * PAGE_SIZE,
    );

    const changePage = (newPage: number) => {
      setPages((previous) => ({ ...previous, [tab]: newPage }));
      // Bring the top of the gallery back into view
      const top = galleryRef.current?.getBoundingClientRect().top;
      if (top !== undefined && top < 0) {
        galleryRef.current?.scrollIntoView?.({ behavior: "smooth" });
      }
    };

    // Shown above and under the gallery
    const pagination = elements.length > PAGE_SIZE && (
      <Pagination
        className="profileGallery__pagination"
        current={page}
        pageSize={PAGE_SIZE}
        total={elements.length}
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
              >
                <span className="profileGallery__tabIcon">{icon}</span>
                {t(`profile.${key}`)}
                <span className="profileGallery__tabCount">{count}</span>
              </button>
            ))}
          </div>
          {pagination}
        </div>

        {elements.length === 0 ? (
          <div className="profileGallery__empty">
            {tab === "looks" ? <CameraOutlined /> : <SkinOutlined />}
            <p>
              {tab === "looks"
                ? t("profile.noPublicLooks")
                : t("profile.noPublicItems")}
            </p>
          </div>
        ) : (
          <div className="profileGallery__grid">
            {visibleElements.map((element) => (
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
                canLike={canLike}
              />
            ))}
          </div>
        )}
        {pagination && (
          <div className="profileGallery__footer">{pagination}</div>
        )}
      </section>
    );
  },
);
