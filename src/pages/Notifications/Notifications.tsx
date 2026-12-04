import React, { useEffect, useState } from "react";
import { BellOutlined } from "@ant-design/icons";
import { observer } from "mobx-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { pageStore } from "@stores/pageStore/pageStore";
import { authStore } from "@stores/authStore/authStore.js";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { postNotificationsSeen } from "./postNotificationsSeen";
import { Notification, NotificationData } from "./Notification/Notification";

import "./Notifications.less";

/** Notifications of the logged-in user: the new ones first, then the rest */
export const Notifications: React.FC = observer(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Notifications unseen when the page was opened keep their "new" look
  // until the user leaves the page, even once they are marked as seen.
  const [newIds] = useState<Set<string>>(
    () =>
      new Set(
        pageStore.notifications
          .filter((notif: NotificationData) => !notif.seen)
          .map((notif: NotificationData) => notif.id),
      ),
  );

  useEffect(() => {
    postNotificationsSeen();
    pageStore.setUnseenNotificationsCount(0);
    pageStore.setMenuSelected("notifications");
  }, []);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      navigate("/");
    }
  }, [authStore.hasAccess, authStore.isCheckingAccess, navigate]);

  const notifications: NotificationData[] = [...pageStore.notifications].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const isNew = (notif: NotificationData) =>
    !notif.seen || newIds.has(notif.id);
  const newNotifications = notifications.filter(isNew);
  const earlierNotifications = notifications.filter((notif) => !isNew(notif));

  const renderList = (list: NotificationData[], markAsNew: boolean) => (
    <ul className="notifications__list">
      {list.map((data) => (
        <Notification
          data={markAsNew ? { ...data, seen: false } : data}
          key={data.id}
        />
      ))}
    </ul>
  );

  return (
    <div className="notifications__main">
      <div className="notifications">
        <header className="notifications__header">
          <h1 className="notifications__title">{t("notifications.title")}</h1>
          <p className="notifications__subtitle">
            {t("notifications.subtitle")}
          </p>
        </header>

        {notifications.length === 0 ? (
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
            {newNotifications.length > 0 && (
              <DetailCard
                className="notifications__card"
                title={
                  <>
                    {t("notifications.new")}
                    <span className="notifications__count">
                      {newNotifications.length}
                    </span>
                  </>
                }
              >
                {renderList(newNotifications, true)}
              </DetailCard>
            )}
            {earlierNotifications.length > 0 && (
              <DetailCard
                className="notifications__card"
                title={t("notifications.earlier")}
              >
                {renderList(earlierNotifications, false)}
              </DetailCard>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
