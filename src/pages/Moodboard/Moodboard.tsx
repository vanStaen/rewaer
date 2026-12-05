import React, { useCallback, useEffect, useRef, useState } from "react";
import { observer } from "mobx-react";
import { Button, Segmented, Select, Spin, notification } from "antd";
import { EyeOutlined, PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

import { authStore } from "@stores/authStore/authStore.js";
import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ADD_INSPIRATION_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import { Inspiration, InspirationSource } from "@type/inspirationTypes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import {
  lookCategoryOptions,
  seasonOptions,
} from "@pages/Looks/LookDetail/helpers/lookLabels";
import { isPrivateInspiration } from "./helpers/isPrivateInspiration";
import { InspirationCard } from "./InspirationCard/InspirationCard";
import { InspirationViewer } from "./InspirationViewer/InspirationViewer";
import {
  deleteInspiration,
  fetchMoodboard,
  updateInspiration,
} from "./moodboardApi";

import "./Moodboard.less";

type SourceFilter = "all" | InspirationSource;
type VisibilityFilter = "all" | "public" | "private";

export const Moodboard: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = (userStore.language ?? "en") as Language;
  const [inspirations, setInspirations] = useState<Inspiration[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<unknown>(null);
  // Inspiration being updated or deleted
  const [busyId, setBusyId] = useState<Inspiration["id"] | null>(null);
  const [source, setSource] = useState<SourceFilter>("all");
  const [visibility, setVisibility] = useState<VisibilityFilter>("all");
  // Tag filters live in the URL, so the tag links of the cards can set them
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get("category");
  const season = searchParams.get("season");
  // Inspiration open in the full screen viewer, in the URL too (shareable,
  // and the back button closes it)
  const openId = searchParams.get("inspiration");
  const setTagFilter = (key: "category" | "season", value: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    setSearchParams(params);
  };

  // The viewer was opened from this page (not from a link): closing it
  // goes back in the history, so the back button does not open it again
  const openedHere = useRef(false);
  useEffect(() => {
    if (!openId) openedHere.current = false;
  }, [openId]);
  const openInspiration = (inspiration: Inspiration) => {
    const params = new URLSearchParams(searchParams);
    params.set("inspiration", String(inspiration.id));
    openedHere.current = true;
    setSearchParams(params);
  };

  const showInspiration = useCallback(
    (id: Inspiration["id"]) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set("inspiration", String(id));
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const closeViewer = useCallback(() => {
    if (openedHere.current) {
      openedHere.current = false;
      navigate(-1);
      return;
    }
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.delete("inspiration");
        return params;
      },
      { replace: true },
    );
  }, [navigate, setSearchParams]);

  const setCommentCount = useCallback(
    (id: Inspiration["id"], commentCount: number) => {
      setInspirations((prev) =>
        prev.map((i) =>
          i.id === id && i.commentCount !== commentCount
            ? { ...i, commentCount }
            : i,
        ),
      );
    },
    [],
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setInspirations(await fetchMoodboard());
    } catch (err) {
      console.error(err);
      setError(err);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    pageStore.setMenuSelected("moodboard");
    load();
  }, []);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  const handleTogglePrivate = async (inspiration: Inspiration) => {
    setBusyId(inspiration.id);
    try {
      const updated = await updateInspiration(inspiration.id, {
        private: !inspiration.private,
      });
      setInspirations((prev) =>
        prev.map((i) => (i.id === inspiration.id ? { ...i, ...updated } : i)),
      );
    } catch (err) {
      notifyError(err, t("moodboard.updateFailed"));
    }
    setBusyId(null);
  };

  // A new picture from the edit tools of the viewer: errors are shown by them
  const handleMediaChange = async (
    inspiration: Inspiration,
    mediaId: string,
  ) => {
    const updated = await updateInspiration(inspiration.id, { mediaId });
    setInspirations((prev) =>
      prev.map((i) => (i.id === inspiration.id ? { ...i, ...updated } : i)),
    );
  };

  const handleDelete = async (inspiration: Inspiration) => {
    setBusyId(inspiration.id);
    try {
      await deleteInspiration(inspiration.id);
      // Deleted from the viewer: it shows the next one (or closes)
      if (openId === String(inspiration.id)) {
        const at = visibleInspirations.findIndex(
          (i) => i.id === inspiration.id,
        );
        const neighbour =
          visibleInspirations[at + 1] ?? visibleInspirations[at - 1];
        if (neighbour) showInspiration(neighbour.id);
        else closeViewer();
      }
      setInspirations((prev) => prev.filter((i) => i.id !== inspiration.id));
      notification.success({
        message: t("moodboard.deleted"),
        placement: "bottomRight",
      });
    } catch (err) {
      notifyError(err, t("moodboard.deleteFailed"));
    }
    setBusyId(null);
  };

  const visibleInspirations = inspirations.filter(
    (inspiration) =>
      (source === "all" || inspiration.source === source) &&
      (visibility === "all" ||
        isPrivateInspiration(inspiration) === (visibility === "private")) &&
      (!category || inspiration.category === category) &&
      (!season || inspiration.season === season),
  );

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
          {t("moodboard.noInspirationYet")}
        </div>
      );
    }
    return (
      <>
        {visibleInspirations.length === 0 && (
          <div className="moodboard__empty">{t("moodboard.noInspiration")}</div>
        )}
        <div className="moodboard__grid" data-testid="moodboard-grid">
          {visibleInspirations.map((inspiration) => (
            <InspirationCard
              key={inspiration.id}
              inspiration={inspiration}
              language={language}
              onTogglePrivate={handleTogglePrivate}
              onDelete={handleDelete}
              isBusy={busyId === inspiration.id}
              onOpen={openInspiration}
            />
          ))}
        </div>
      </>
    );
  };

  return (
    <div className="moodboard__main">
      <div className="moodboard__page">
        <div className="moodboard__header">
          <div className="moodboard__heading">
            <div className="moodboard__titleRow">
              <h1 className="moodboard__title">
                {t("moodboard.yourMoodboard")}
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
            <p className="moodboard__tagline">{t("moodboard.tagline")}</p>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            className="upload-button"
            onClick={() => navigate(ADD_INSPIRATION_PATH)}
          >
            {t("moodboard.addInspiration")}
          </Button>
        </div>

        <div className="moodboard__toolbar">
          <Segmented<SourceFilter>
            value={source}
            onChange={setSource}
            options={[
              { value: "all", label: t("moodboard.all") },
              { value: "mine", label: t("moodboard.fromMe") },
              { value: "visitors", label: t("moodboard.fromVisitors") },
            ]}
          />
          <div className="moodboard__tagFilters">
            <Select<VisibilityFilter>
              className="moodboard__visibility"
              value={visibility}
              onChange={setVisibility}
              aria-label={t("moodboard.visibility")}
              popupMatchSelectWidth={false}
              labelRender={({ label }) => (
                <span className="moodboard__selectLabel">
                  <EyeOutlined /> {label}
                </span>
              )}
              options={[
                { value: "all", label: t("moodboard.allInspirations") },
                { value: "public", label: t("moodboard.publicInspirations") },
                { value: "private", label: t("moodboard.privateInspirations") },
              ]}
            />
            <Select
              className="moodboard__tagFilter"
              allowClear
              value={category ?? undefined}
              placeholder={t("looks.selectCategory")}
              aria-label={t("looks.selectCategory")}
              options={lookCategoryOptions(language)}
              onChange={(value) => setTagFilter("category", value ?? null)}
            />
            <Select
              className="moodboard__tagFilter"
              allowClear
              value={season ?? undefined}
              placeholder={t("looks.selectSeason")}
              aria-label={t("looks.selectSeason")}
              options={seasonOptions(language)}
              onChange={(value) => setTagFilter("season", value ?? null)}
            />
          </div>
        </div>

        {renderContent()}
      </div>
      {openId &&
        !isLoading &&
        visibleInspirations.some((i) => String(i.id) === openId) && (
          <InspirationViewer
            inspirations={visibleInspirations}
            activeId={openId}
            language={language}
            me={{
              id: userStore.id,
              userName: userStore.userName,
              avatar: userStore.avatar,
            }}
            onActiveChange={showInspiration}
            onCommentCountChange={setCommentCount}
            onTogglePrivate={handleTogglePrivate}
            onDelete={handleDelete}
            busyId={busyId}
            onMediaChange={handleMediaChange}
            onClose={closeViewer}
          />
        )}
    </div>
  );
});
