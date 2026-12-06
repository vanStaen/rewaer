import React, { useCallback, useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Button, Spin } from "antd";
import { CameraOutlined, SkinOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ITEMS_PATH, LOOKS_PATH, getProfilePath } from "@helpers/routes";
import {
  ElementCard,
  ProfileElement,
} from "@pages/Profile/ProfileGallery/ProfileGallery";
import { fetchUserWardrobe, WardrobeKind } from "./userWardrobeApi";

import "@pages/Moodboard/Moodboard.less";
import "@pages/Profile/ProfileGallery/ProfileGallery.less";

const OWN_PAGE: Record<WardrobeKind, string> = {
  items: ITEMS_PATH,
  looks: LOOKS_PATH,
};

const TEXTS = {
  items: {
    title: "userWardrobe.userItems",
    tagline: "userWardrobe.itemsTagline",
    empty: "userWardrobe.noPublicItems",
    count: "userWardrobe.itemsCount",
    openMine: "userWardrobe.openMyItems",
  },
  looks: {
    title: "userWardrobe.userLooks",
    tagline: "userWardrobe.looksTagline",
    empty: "userWardrobe.noPublicLooks",
    count: "userWardrobe.looksCount",
    openMine: "userWardrobe.openMyLooks",
  },
} as const;

interface UserWardrobeProps {
  kind: WardrobeKind;
}

/**
 * The public items or looks of another user (/items/:userName,
 * /looks/:userName). Not found if one of the two users blocked the other.
 */
export const UserWardrobe: React.FC<UserWardrobeProps> = observer(
  ({ kind }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { userName = "" } = useParams<{ userName: string }>();
    const isMe = Boolean(userStore.userName) && userStore.userName === userName;
    const [elements, setElements] = useState<ProfileElement[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(!isMe);
    const [error, setError] = useState<unknown>(null);
    const texts = TEXTS[kind];
    const Icon = kind === "looks" ? CameraOutlined : SkinOutlined;

    const load = useCallback(async () => {
      setIsLoading(true);
      setError(null);
      try {
        setElements(await fetchUserWardrobe(kind, userName));
      } catch (err) {
        console.error(err);
        setError(err);
      }
      setIsLoading(false);
    }, [kind, userName]);

    useEffect(() => {
      if (!isMe && userName) load();
    }, [load, isMe, userName]);

    useEffect(() => {
      pageStore.setMenuSelected(kind);
    }, [kind]);

    useEffect(() => {
      if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
        window.location.href = "../";
      }
    }, [authStore.hasAccess]);

    // One's own items or looks are on their own page
    if (isMe) return <Navigate to={OWN_PAGE[kind]} replace />;

    const renderContent = () => {
      if (error) {
        return <ErrorState error={error} onRetry={load} fullPage={false} />;
      }
      if (isLoading) {
        return (
          <div className="moodboard__empty">
            <Spin size="large" />
          </div>
        );
      }
      if (elements.length === 0) {
        return (
          <div className="moodboard__empty">
            {t(texts.empty, { name: userName })}
          </div>
        );
      }
      return (
        <div className="profileGallery__grid" data-testid="user-wardrobe-grid">
          {elements.map((element) => (
            <ElementCard
              key={element.id}
              element={element}
              bucket={kind}
              to={null}
              canLike
            />
          ))}
        </div>
      );
    };

    return (
      <div className="moodboard__main">
        <div className="moodboard__page">
          <div className="moodboard__header">
            <div className="moodboard__heading">
              <div className="moodboard__titleRow">
                <h1 className="moodboard__title">
                  {t(texts.title, { name: userName })}
                </h1>
                {!isLoading && !error && (
                  <span
                    className="moodboard__count"
                    data-testid="user-wardrobe-count"
                  >
                    {t(texts.count, { count: elements.length })}
                  </span>
                )}
              </div>
              <p className="moodboard__tagline">
                {t(texts.tagline)}{" "}
                <Link
                  to={getProfilePath(userName)}
                  className="moodboard__uploader"
                >
                  {t("moodboard.seeProfile", { name: userName })}
                </Link>
              </p>
            </div>
            <Button
              size="large"
              icon={<Icon />}
              className="upload-button"
              onClick={() => navigate(OWN_PAGE[kind])}
            >
              {t(texts.openMine)}
            </Button>
          </div>
          {renderContent()}
        </div>
      </div>
    );
  },
);

/** The public items of another user: /items/:userName */
export const UserItems: React.FC = () => <UserWardrobe kind="items" />;

/** The public looks of another user: /looks/:userName */
export const UserLooks: React.FC = () => <UserWardrobe kind="looks" />;
