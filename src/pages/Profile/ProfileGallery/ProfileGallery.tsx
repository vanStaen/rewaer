import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Spin } from "antd";
import { CameraOutlined, LikeOutlined, SkinOutlined } from "@ant-design/icons";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { useMediaUrl } from "@hooks/useMediaUrl";
import { LookPatchwork } from "@components/LookPatchwork/LookPatchwork";

import "./ProfileGallery.less";

export interface ProfileElement {
  id: number | string;
  title?: string | null;
  mediaId?: string | null;
  itemMediaIds?: string[] | null;
  likes?: unknown[] | null;
}

type Tab = "looks" | "items";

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
}

const ElementCard: React.FC<ElementCardProps> = ({ element, bucket, to }) => {
  const { t } = useTranslation();
  const likes = element.likes?.length ?? 0;
  const content = (
    <>
      <ElementPicture element={element} bucket={bucket} />
      <div className="profileGallery__cardBody">
        <div className="profileGallery__cardTitle">
          {element.title || t("profile.untitled")}
        </div>
        {likes > 0 && (
          <div className="profileGallery__cardMeta">
            <LikeOutlined /> {likes}
          </div>
        )}
      </div>
    </>
  );

  return to ? (
    <Link to={to} className="profileGallery__card" data-testid="profileCard">
      {content}
    </Link>
  ) : (
    <div
      className="profileGallery__card profileGallery__card--static"
      data-testid="profileCard"
    >
      {content}
    </div>
  );
};

interface ProfileGalleryProps {
  looks: ProfileElement[];
  items: ProfileElement[];
  /** Own looks and items link to their page */
  isMe: boolean;
}

/** Public looks and items of a user, one tab each */
export const ProfileGallery: React.FC<ProfileGalleryProps> = observer(
  ({ looks, items, isMe }) => {
    const { t } = useTranslation();
    const [tab, setTab] = useState<Tab>("looks");

    const tabs: { key: Tab; icon: React.ReactNode; count: number }[] = [
      { key: "looks", icon: <CameraOutlined />, count: looks.length },
      { key: "items", icon: <SkinOutlined />, count: items.length },
    ];
    const elements = tab === "looks" ? looks : items;

    return (
      <section className="profileGallery">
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
              {icon}
              {t(`profile.${key}`)}
              <span className="profileGallery__tabCount">{count}</span>
            </button>
          ))}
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
            {elements.map((element) => (
              <ElementCard
                key={element.id}
                element={element}
                bucket={tab}
                to={isMe ? `/${tab}/${element.id}` : null}
              />
            ))}
          </div>
        )}
      </section>
    );
  },
);
