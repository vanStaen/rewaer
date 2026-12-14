import React, { useEffect, useRef } from "react";
import {
  BellOutlined,
  CheckOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import { observer } from "mobx-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { pageStore } from "@stores/pageStore/pageStore";
import { authStore } from "@stores/authStore/authStore.js";
import { Notification, NotificationData } from "./Notification/Notification";

import "./Notifications.less";

const byDateDesc = (a: NotificationData, b: NotificationData): number =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

/**
 * Notifications of the logged-in user: the unseen ones first, then the seen
 * ones. A notification becomes seen once it was clicked. The seen ones are
 * loaded page by page, as the user scrolls down.
 */
export const Notifications: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    pageStore.setMenuSelected("notifications");
    pageStore.resetSeenNotifications();
  }, []);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      navigate("/");
    }
  }, [authStore.hasAccess, authStore.isCheckingAccess, navigate]);

  const unseen: NotificationData[] = [...pageStore.notifications].sort(
    byDateDesc,
  );
  const seen: NotificationData[] = [...pageStore.seenNotifications].sort(
    byDateDesc,
  );
  const hasMore: boolean = pageStore.seenNotificationsHasMore;
  const isLoading: boolean = pageStore.isLoadingSeenNotifications;

  // Lazy loading: next page of seen notifications once the bottom is visible.
  // A new observer after each page, so it loads again if still in view.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoading) return;
    if (typeof IntersectionObserver === "undefined") {
      pageStore.fetchMoreSeenNotifications();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          pageStore.fetchMoreSeenNotifications();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoading, seen.length]);

  const renderList = (list: NotificationData[]) => (
    <ul className="notifications__list">
      {list.map((data) => (
        <Notification data={data} key={data.id} />
      ))}
    </ul>
  );

  const isEmpty =
    unseen.length === 0 && seen.length === 0 && !hasMore && !isLoading;

  return (
    <div className="notifications__main">
      <div className="notifications">
        <header className="notifications__header">
          <div className="notifications__heading">
            <h1 className="notifications__title">{t("notifications.title")}</h1>
            <p className="notifications__subtitle">
              {t("notifications.subtitle")}
            </p>
          </div>
          <button
            type="button"
            className="notifications__markAll"
            disabled={unseen.length === 0}
            onClick={() => pageStore.markAllNotificationsSeen()}
          >
            <CheckOutlined />
            {t("notifications.markAllSeen")}
          </button>
        </header>

        {isEmpty ? (
          <div className="notifications__empty">
            <BellOutlined className="notifications__emptyIcon" />
            <h2 className="notifications__emptyTitle">
              {t("notifications.emptyTitle")}
            </h2>
            <p className="notifications__emptyDescription">
              {t("notifications.emptyDescription")}
            </p>
          </div>
        ) : (
          <div className="notifications__sections">
            {unseen.length > 0 && (
              <section className="notifications__section">
                <h2 className="notifications__sectionTitle">
                  {t("notifications.unseen")}
                  <span className="notifications__count">{unseen.length}</span>
                </h2>
                {renderList(unseen)}
              </section>
            )}
            {seen.length > 0 && (
              <section className="notifications__section">
                <h2 className="notifications__sectionTitle">
                  {t("notifications.seen")}
                </h2>
                {renderList(seen)}
              </section>
            )}
          </div>
        )}

        {hasMore && (
          <div
            ref={sentinelRef}
            className="notifications__loader"
            data-testid="notifications-loader"
          >
            {isLoading && (
              <span
                className="notifications__loading"
                role="status"
                data-testid="notifications-loading"
              >
                <LoadingOutlined className="notifications__spinner" />
                <span>{t("notifications.loading")}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
