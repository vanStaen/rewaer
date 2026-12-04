import React, { useState } from "react";
import { Link } from "react-router-dom";
import { notification } from "antd";
import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { deleteBlock, BlockedUser } from "@helpers/moderationApi";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { FriendAvatar } from "@pages/Items/ItemDetail/components/ItemFriendsCard/FriendAvatar";

import "./BlockedUsers.less";

/** Users blocked by the logged-in user, who can be unblocked from here */
export const BlockedUsers: React.FC = observer(() => {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState<number | null>(null);
  const blocked: BlockedUser[] = userStore.blockedUsers ?? [];

  const handleUnblock = async (user: BlockedUser) => {
    setBusyId(user.id);
    try {
      await deleteBlock(user.id);
      await userStore.fetchBlockedUsers();
    } catch (error) {
      console.error(error);
      notification.error({
        message: t("main.pleaseReload"),
        placement: "bottomRight",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DetailCard
      className="blockedUsers"
      title={
        <>
          {t("settings.blockedUsers")}
          {blocked.length > 0 && (
            <span className="blockedUsers__count">{blocked.length}</span>
          )}
        </>
      }
      description={
        blocked.length === 0
          ? t("settings.noBlockedUsers")
          : t("settings.blockedUsersDescription")
      }
    >
      {blocked.length > 0 && (
        <ul className="blockedUsers__list">
          {blocked.map((user) => {
            const name = user.userName ?? t("settings.deletedUser");
            return (
              <li key={user.id} className="blockedUsers__row">
                {user.userName ? (
                  <Link
                    to={`/${encodeURIComponent(user.userName)}`}
                    className="blockedUsers__user"
                  >
                    <FriendAvatar
                      friend={{ ...user, userName: name }}
                      size={36}
                    />
                    <span className="blockedUsers__name">@{name}</span>
                  </Link>
                ) : (
                  <span className="blockedUsers__user">
                    <FriendAvatar
                      friend={{ ...user, userName: name }}
                      size={36}
                    />
                    <span className="blockedUsers__name">{name}</span>
                  </span>
                )}
                <button
                  type="button"
                  className="blockedUsers__unblock"
                  onClick={() => handleUnblock(user)}
                  disabled={busyId !== null}
                  aria-label={`${t("profile.unblock")} ${name}`}
                >
                  {t("profile.unblock")}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </DetailCard>
  );
});
