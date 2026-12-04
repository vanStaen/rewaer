import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Dropdown, MenuProps, Modal, Tooltip, notification } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import {
  EllipsisOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  FlagOutlined,
  MailOutlined,
  SettingOutlined,
  StopOutlined,
  UserAddOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";

import { profileStore } from "@stores/profileStore/profileStore";
import { userStore } from "@stores/userStore/userStore.js";
import { deleteBlock, postBlock } from "@helpers/moderationApi";
import { getRelationship } from "../helpers/profileHelpers";
import { ReportUserModal } from "../ReportUser/ReportUserModal";
import { deleteFriend } from "./deleteFriend";
import { deleteFollow } from "./deleteFollow";
import { deleteFriendRequest } from "./deleteFriendRequest";
import { postFollow } from "./postFollow";
import { postFriendRequest } from "./postFriendRequest";

import "./ProfileActions.less";

type Action =
  | "follow"
  | "unfollow"
  | "request"
  | "unrequest"
  | "unfriend"
  | "block"
  | "unblock";

const ACTIONS: Record<Action, (id: number) => Promise<unknown>> = {
  follow: postFollow,
  unfollow: deleteFollow,
  request: postFriendRequest,
  unrequest: deleteFriendRequest,
  unfriend: deleteFriend,
  block: postBlock,
  unblock: deleteBlock,
};

interface ProfileActionsProps {
  isMe: boolean;
}

/** Friend / follow buttons, or a link to the settings on your own profile */
export const ProfileActions: React.FC<ProfileActionsProps> = observer(
  ({ isMe }) => {
    const { t } = useTranslation();
    const [busy, setBusy] = useState<Action | null>(null);
    const [reportOpen, setReportOpen] = useState(false);
    const [modal, contextHolder] = Modal.useModal();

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
    const isBlocked = (userStore.blockedUsers ?? []).some(
      (user: { id: number | string }) =>
        Number(user.id) === Number(profileStore.id),
    );

    const handleClick = async (action: Action) => {
      if (busy || profileStore.id === null) return;
      setBusy(action);
      try {
        await ACTIONS[action](profileStore.id);
        await Promise.all([
          userStore.fetchUserData(false),
          userStore.fetchBlockedUsers?.(),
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

    const confirmBlock = () => {
      modal.confirm({
        title: t("profile.blockConfirmTitle", {
          userName: profileStore.userName,
        }),
        content: t("profile.blockConfirmDescription"),
        okText: t("profile.block"),
        okButtonProps: { danger: true },
        cancelText: t("report.cancel"),
        onOk: () => handleClick("block"),
      });
    };

    const handleReported = (alsoBlock: boolean) => {
      setReportOpen(false);
      if (alsoBlock) handleClick("block");
    };

    const menuItems: MenuProps["items"] = [
      {
        key: "report",
        icon: <FlagOutlined />,
        label: t("profile.report"),
      },
      {
        key: "block",
        icon: <StopOutlined />,
        label: isBlocked ? t("profile.unblock") : t("profile.block"),
        danger: !isBlocked,
      },
    ];

    const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
      if (key === "report") setReportOpen(true);
      if (key === "block") {
        if (isBlocked) handleClick("unblock");
        else confirmBlock();
      }
    };

    // "..." menu with report / block, at the top right of the profile header
    const safetyButtons = (
      <>
        <Dropdown
          menu={{ items: menuItems, onClick: handleMenuClick }}
          trigger={["click"]}
          placement="bottomRight"
          disabled={busy !== null}
        >
          <button
            type="button"
            className="profileActions__more"
            aria-label={t("profile.moreActions")}
            disabled={busy !== null}
          >
            <EllipsisOutlined />
          </button>
        </Dropdown>
        <ReportUserModal
          open={reportOpen}
          userId={profileStore.id ?? 0}
          userName={profileStore.userName ?? ""}
          isBlocked={isBlocked}
          onClose={() => setReportOpen(false)}
          onReported={handleReported}
        />
        {contextHolder}
      </>
    );

    // A blocked user can only be unblocked (or reported)
    if (isBlocked) {
      return <div className="profileActions">{safetyButtons}</div>;
    }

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
        {safetyButtons}
      </div>
    );
  },
);
