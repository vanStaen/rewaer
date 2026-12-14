import React, {
  startTransition,
  useCallback,
  useEffect,
  useState,
} from "react";
import { observer } from "mobx-react";
import { Button, Segmented, Select, Spin, notification } from "antd";
import { EyeOutlined, PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { pageStore } from "@stores/pageStore/pageStore.js";
import { userStore } from "@stores/userStore/userStore.js";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ADD_INSPIRATION_PATH } from "@helpers/routes";
import { notifyError } from "@helpers/notifyError";
import {
  Inspiration,
  InspirationSource,
  LinkedSelection,
} from "@type/inspirationTypes";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { InspirationCard } from "./InspirationCard/InspirationCard";
import { LinkedElementsPicker } from "./LinkedElements/LinkedElementsPicker";
import {
  useItemSubtitle,
  useOwnLinkables,
} from "./LinkedElements/useLinkables";
import { InspirationViewer } from "./InspirationViewer/InspirationViewer";
import { useViewerParam } from "./InspirationViewer/useViewerParam";
import {
  deleteInspiration,
  fetchMoodboard,
  updateInspiration,
} from "./moodboardApi";
import { useRedirectIfLoggedOut } from "@hooks/useRedirectIfLoggedOut";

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
  // Inspiration open in the full screen viewer, in the URL (shareable, and
  // the back button closes it)
  const {
    openId,
    open: openInspiration,
    show: showInspiration,
    close: closeViewer,
  } = useViewerParam();
  // Inspiration whose linked items and looks are being changed
  const [linking, setLinking] = useState<Inspiration | null>(null);
  const linkables = useOwnLinkables();
  const getItemSubtitle = useItemSubtitle(userStore.gender);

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

  useRedirectIfLoggedOut();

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
    replaceOriginal?: boolean,
  ) => {
    const updated = await updateInspiration(
      inspiration.id,
      replaceOriginal ? { mediaId, replaceOriginal } : { mediaId },
    );
    setInspirations((prev) =>
      prev.map((i) => (i.id === inspiration.id ? { ...i, ...updated } : i)),
    );
  };

  const openLinkPicker = (inspiration: Inspiration) => {
    linkables.load();
    setLinking(inspiration);
  };

  const handleLinksChange = async (selection: LinkedSelection) => {
    const inspiration = linking;
    setLinking(null);
    if (!inspiration) return;
    setBusyId(inspiration.id);
    try {
      const updated = await updateInspiration(inspiration.id, selection);
      setInspirations((prev) =>
        prev.map((i) => (i.id === inspiration.id ? { ...i, ...updated } : i)),
      );
    } catch (err) {
      notifyError(err, t("moodboard.updateFailed"));
    }
    setBusyId(null);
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
      // React Router applies the URL change above in a transition: remove the
      // inspiration in the same transition, so that the viewer goes straight
      // to the next one instead of closing and opening again
      startTransition(() => {
        setInspirations((prev) => prev.filter((i) => i.id !== inspiration.id));
      });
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
        inspiration.private === (visibility === "private")),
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
              onTogglePrivate={handleTogglePrivate}
              onDelete={handleDelete}
              isBusy={busyId === inspiration.id}
              onOpen={openInspiration}
              language={language}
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
          <div className="moodboard__filters">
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
            onEditLinks={openLinkPicker}
            onClose={closeViewer}
          />
        )}
      <LinkedElementsPicker
        open={linking !== null}
        title={t("inspirationLinks.pickerTitle")}
        items={linkables.items}
        looks={linkables.looks}
        isLoading={linkables.isLoading}
        selection={{
          items: linking?.items ?? [],
          looks: linking?.looks ?? [],
        }}
        getItemSubtitle={getItemSubtitle}
        onConfirm={handleLinksChange}
        onClose={() => setLinking(null)}
      />
    </div>
  );
});
