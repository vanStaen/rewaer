import React, { useCallback, useEffect, useState } from "react";
import { observer } from "mobx-react";
import { Button, Spin, notification } from "antd";
import { BulbOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { MOODBOARD_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { Inspiration } from "@type/inspirationTypes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { InspirationCard } from "../InspirationCard/InspirationCard";
import { fetchUserMoodboard, repostInspiration } from "../moodboardApi";

import "../Moodboard.less";

/**
 * The moodboard of another user: their public inspirations, which the
 * viewer can repost on their own moodboard.
 */
export const UserMoodboard: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userName = "" } = useParams<{ userName: string }>();
  const language = (userStore.language ?? "en") as Language;
  const [inspirations, setInspirations] = useState<Inspiration[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<unknown>(null);
  // Inspiration being reposted
  const [busyId, setBusyId] = useState<Inspiration["id"] | null>(null);
  const isMe = Boolean(userStore.userName) && userStore.userName === userName;

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setInspirations(await fetchUserMoodboard(userName));
    } catch (err) {
      console.error(err);
      setError(err);
    }
    setIsLoading(false);
  }, [userName]);

  useEffect(() => {
    pageStore.setMenuSelected("moodboard");
    if (!isMe) load();
  }, [load, isMe]);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  const handleRepost = async (inspiration: Inspiration) => {
    setBusyId(inspiration.id);
    try {
      await repostInspiration(inspiration.id);
      setInspirations((prev) =>
        prev.map((i) =>
          i.id === inspiration.id ? { ...i, reposted: true } : i,
        ),
      );
      notification.success({
        message: t("moodboard.repostDone"),
        placement: "bottomRight",
        btn: (
          <Button size="small" onClick={() => navigate(MOODBOARD_PATH)}>
            {t("moodboard.openMine")}
          </Button>
        ),
      });
    } catch (err) {
      notifyError(err, t("moodboard.repostFailed"));
    }
    setBusyId(null);
  };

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
          {t("moodboard.noPublicInspiration", { name: userName })}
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
            onRepost={handleRepost}
            language={language}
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
                {t("moodboard.userMoodboard", { name: userName })}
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
              <Link to={`/${userName}`} className="moodboard__uploader">
                {t("moodboard.seeProfile", { name: userName })}
              </Link>
            </p>
          </div>
          <Button
            size="large"
            icon={<BulbOutlined />}
            className="upload-button"
            onClick={() => navigate(MOODBOARD_PATH)}
          >
            {t("moodboard.openMine")}
          </Button>
        </div>
        {renderContent()}
      </div>
    </div>
  );
});
