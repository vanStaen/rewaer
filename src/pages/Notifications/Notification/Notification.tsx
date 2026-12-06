import React, { useState, MouseEvent, KeyboardEvent } from "react";
import {
  CloseOutlined,
  LoadingOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { notification as toast } from "antd";
import { observer } from "mobx-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

import { postFollow } from "@pages/Profile/ProfileActions/postFollow";
import { postAcceptRequest } from "@pages/Profile/ProfileActions/postAcceptRequest";
import { userStore } from "@stores/userStore/userStore.js";
import { pageStore } from "@stores/pageStore/pageStore";
import { useMediaUrl } from "@hooks/useMediaUrl";
import { deleteNotification } from "./deleteNotification";
import { NotificationMessage } from "./NotificationMessage";
import { NotificationActions } from "./NotificationActions";
import { getNotificationIcon } from "./notificationIcons";
import {
  getNotificationBucket,
  getNotificationLink,
} from "./notificationUtils";
import { notifyError } from "@helpers/notifyError";

dayjs.extend(relativeTime);

export interface NotificationData {
  id: string;
  type: number;
  seen: boolean;
  title: string;
  createdAt: string;
  mediaUrl: string;
  actionData: number;
}

interface NotificationProps {
  data: NotificationData;
}

/** One row of the notifications list */
export const Notification: React.FC<NotificationProps> = observer(
  ({ data }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [isBusy, setIsBusy] = useState(false);
    const [isRemoving, setIsRemoving] = useState(false);

    const { id, type, seen, title, createdAt, mediaUrl, actionData } = data;
    const bucket = getNotificationBucket(type);
    const link = getNotificationLink(type, title, actionData);
    const icon = getNotificationIcon(type);
    const isUser = bucket === "users";

    const [mediaS3Url, mediaLoading, mediaError] = useMediaUrl(
      mediaUrl,
      bucket,
      "t",
    );

    const isNotFollowed = !userStore.followed.some(
      (followed: { userName: string }) => followed.userName === title,
    );
    const isNotFriend = !userStore.friends.some(
      (friend: { userName: string }) => friend.userName === title,
    );

    // A notification becomes seen once the user clicked it, or a link in it
    const markSeen = (): void => {
      if (!seen) pageStore.markNotificationSeen(id);
    };

    const openHandler = (): void => {
      markSeen();
      if (link) navigate(link);
    };

    const keyDownHandler = (event: KeyboardEvent<HTMLLIElement>): void => {
      if (event.target !== event.currentTarget) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openHandler();
      }
    };

    const deleteHandler = async (
      event: MouseEvent<HTMLElement>,
    ): Promise<void> => {
      event.stopPropagation();
      setIsRemoving(true);
      const result = await deleteNotification(id);
      if (result) {
        pageStore.removeNotification(id);
      } else {
        setIsRemoving(false);
        toast.error({
          message: t("notifications.deleteFailed"),
          placement: "bottomRight",
        });
      }
    };

    const runAction = async (
      event: MouseEvent<HTMLElement>,
      action: (id: number) => Promise<unknown>,
    ): Promise<void> => {
      event.stopPropagation();
      setIsBusy(true);
      try {
        await action(actionData);
        await userStore.fetchUserData(false);
      } catch (e) {
        console.error(e);
        notifyError(e);
      } finally {
        setIsBusy(false);
      }
    };

    const className = [
      "notification",
      seen ? "notification--seen" : "notification--new",
      link || !seen ? "notification--clickable" : "",
      isRemoving ? "notification--removing" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <li
        className={className}
        onClick={openHandler}
        onKeyDown={keyDownHandler}
        tabIndex={link || !seen ? 0 : undefined}
        data-testid={`notification-row-${id}`}
      >
        <div
          className={`notification__media${
            isUser ? " notification__media--user" : ""
          }`}
        >
          {mediaLoading ? (
            <span className="notification__placeholder">
              <LoadingOutlined />
            </span>
          ) : mediaS3Url && !mediaError ? (
            <img src={mediaS3Url} alt="" className="notification__image" />
          ) : (
            <span className="notification__placeholder">
              {isUser ? <UserOutlined /> : icon}
            </span>
          )}
          {icon && (
            <span className="notification__badge" aria-hidden="true">
              {icon}
            </span>
          )}
        </div>

        <div className="notification__body">
          <NotificationMessage
            type={type}
            title={title}
            onLinkClick={markSeen}
          />
          <time className="notification__date" dateTime={createdAt}>
            {!seen && <span className="notification__dot" aria-hidden="true" />}
            {dayjs(createdAt).fromNow()}
          </time>
        </div>

        <div className="notification__actions">
          <NotificationActions
            type={type}
            isLoading={userStore.isLoading}
            isBusy={isBusy}
            isNotFriend={isNotFriend}
            isNotFollowed={isNotFollowed}
            onAcceptRequest={(e) => runAction(e, postAcceptRequest)}
            onFollowBack={(e) => runAction(e, postFollow)}
          />
          <button
            type="button"
            className="notification__delete"
            aria-label={t("notifications.delete")}
            title={t("notifications.delete")}
            disabled={isRemoving}
            onClick={deleteHandler}
          >
            <CloseOutlined />
          </button>
        </div>
      </li>
    );
  },
);
