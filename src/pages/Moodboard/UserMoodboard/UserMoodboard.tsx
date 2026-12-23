import React, { useEffect } from "react";
import { observer } from "mobx-react";
import { Spin } from "antd";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useParams } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { isFeatureHidden } from "@helpers/features";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { useProfileName } from "@hooks/useProfileOwner";
import { UserPageActions } from "@components/UserPageActions/UserPageActions";
import { MOODBOARD_PATH, getProfilePath } from "@helpers/routes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { InspirationCard } from "../InspirationCard/InspirationCard";
import { useViewerParam } from "../InspirationViewer/useViewerParam";
import { useUserMoodboard } from "./useUserMoodboard";
import { PublicInspirationViewer } from "./PublicInspirationViewer";
import { useRedirectIfLoggedOut } from "@hooks/useRedirectIfLoggedOut";

import "../Moodboard.less";

/**
 * The moodboard of another user: their public inspirations, which the
 * viewer can repost on their own moodboard.
 */
export const UserMoodboard: React.FC = observer(() => {
  const { t } = useTranslation();
  const { userName = "" } = useParams<{ userName: string }>();
  const language = (userStore.language ?? "en") as Language;
  const isMe = Boolean(userStore.userName) && userStore.userName === userName;
  const {
    inspirations,
    isLoading,
    error,
    load,
    busyId,
    repost,
    setCommentCount,
  } = useUserMoodboard(userName, !isMe);
  const viewer = useViewerParam();
  // The user is called by their first name (the user name if they have none)
  const name = useProfileName(isMe ? "" : userName);

  useEffect(() => {
    pageStore.setMenuSelected("moodboard");
  }, []);

  useRedirectIfLoggedOut();

  // One's own moodboard is the moodboard page
  if (isMe) return <Navigate to={MOODBOARD_PATH} replace />;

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
    if (inspirations.length === 0) {
      return (
        <div className="moodboard__empty">
          {t("moodboard.noPublicInspiration", { name: name || userName })}
        </div>
      );
    }
    return (
      <div className="moodboard__grid" data-testid="moodboard-grid">
        {inspirations.map((inspiration) => (
          <InspirationCard
            key={inspiration.id}
            inspiration={inspiration}
            isBusy={busyId === inspiration.id}
            // Reposts go on one's own moodboard: not when it is hidden
            onRepost={isFeatureHidden("moodboard") ? undefined : repost}
            viewerId={userStore.id}
            onOpen={viewer.open}
            language={language}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="moodboard__main">
      <div className="moodboard__page">
        <div className="moodboard__header moodboard__header--userPage">
          <div className="moodboard__heading">
            <div className="moodboard__titleRow">
              <h1 className="moodboard__title">
                {name ? t("moodboard.userMoodboard", { name }) : "\u00a0"}
              </h1>
              {!isLoading && !error && (
                <span
                  className="moodboard__count"
                  data-testid="moodboard-count"
                >
                  {t("moodboard.inspirationsCount", {
                    count: inspirations.length,
                  })}
                </span>
              )}
            </div>
            <p className="moodboard__tagline">
              {t("moodboard.userTagline")}{" "}
              <Link
                to={getProfilePath(userName)}
                className="moodboard__uploader"
              >
                {t("moodboard.seeProfile", { name: name || userName })}
              </Link>
            </p>
          </div>
          <UserPageActions userName={userName} name={name} />
        </div>
        {renderContent()}
      </div>
      <PublicInspirationViewer
        inspirations={inspirations}
        isLoading={isLoading}
        viewer={viewer}
        onCommentCountChange={setCommentCount}
      />
    </div>
  );
});
