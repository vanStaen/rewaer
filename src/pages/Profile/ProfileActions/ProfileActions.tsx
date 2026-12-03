import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Tooltip, notification } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import {
  EyeInvisibleOutlined,
  EyeOutlined,
  MailOutlined,
  SettingOutlined,
  UserAddOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";

import { profileStore } from "@stores/profileStore/profileStore";
import { userStore } from "@stores/userStore/userStore.js";
import { getRelationship } from "../helpers/profileHelpers";
import { deleteFriend } from "./deleteFriend";
import { deleteFollow } from "./deleteFollow";
import { deleteFriendRequest } from "./deleteFriendRequest";
import { postFollow } from "./postFollow";
import { postFriendRequest } from "./postFriendRequest";

import "./ProfileActions.less";

type Action = "follow" | "unfollow" | "request" | "unrequest" | "unfriend";

const ACTIONS: Record<Action, (id: number) => Promise<unknown>> = {
  follow: postFollow,
  unfollow: deleteFollow,
  request: postFriendRequest,
  unrequest: deleteFriendRequest,
  unfriend: deleteFriend,
};

interface ProfileActionsProps {
  isMe: boolean;
}

/** Friend / follow buttons, or a link to the settings on your own profile */
export const ProfileActions: React.FC<ProfileActionsProps> = observer(
  ({ isMe }) => {
    const { t } = useTranslation();
    const [busy, setBusy] = useState<Action | null>(null);

    if (isMe) {
      return (
        <div className="profileActions">
          <Link to="/editsettings" className="profileActions__button">
            <SettingOutlined />
            {t("profile.editSettings")}
          </Link>
        </div>
      );
    }

    // No actions for visitors who are not logged in
    if (!userStore.id) return null;

    const { isFriend, isPending, isFollowed } = getRelationship(
      profileStore.id,
      userStore,
    );

    const handleClick = async (action: Action) => {
      if (busy || profileStore.id === null) return;
      setBusy(action);
      try {
        await ACTIONS[action](profileStore.id);
        await Promise.all([
          userStore.fetchUserData(false),
          profileStore.fetchProfileData(profileStore.userName, false),
        ]);
      } catch (error) {
        console.error(error);
        notification.error({
          message: t("main.pleaseReload"),
          placement: "bottomRight",
        });
      } finally {
        setBusy(null);
      }
    };

    const friendAction: "unrequest" | "unfriend" | "request" = isPending
      ? "unrequest"
      : isFriend
        ? "unfriend"
        : "request";
    const friendLabel = {
      unrequest: t("profile.deletePendingRequest"),
      unfriend: t("profile.unfriendRequest"),
      request: t("profile.sendFriendRequest"),
    }[friendAction];

    return (
      <div className="profileActions">
        <button
          type="button"
          className={`profileActions__button ${
            friendAction === "request" ? "profileActions__button--primary" : ""
          }`.trim()}
          onClick={() => handleClick(friendAction)}
          disabled={busy !== null}
        >
          {friendAction === "request" ? (
            <UserAddOutlined />
          ) : (
            <UserDeleteOutlined />
          )}
          {friendLabel}
        </button>
        <button
          type="button"
          className="profileActions__button"
          onClick={() => handleClick(isFollowed ? "unfollow" : "follow")}
          disabled={busy !== null}
        >
          {isFollowed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
          {isFollowed ? t("profile.unfollow") : t("profile.follow")}
        </button>
        <Tooltip title={t("profile.comingSoon")}>
          <button
            type="button"
            className="profileActions__button"
            disabled
            aria-label={t("profile.sendMessage")}
          >
            <MailOutlined />
            <span className="profileActions__label">
              {t("profile.sendMessage")}
            </span>
          </button>
        </Tooltip>
      </div>
    );
  },
);
