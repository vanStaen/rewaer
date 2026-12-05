import React, { useEffect } from "react";
import { useParams } from "react-router-dom";
import { observer } from "mobx-react";
import { Spin } from "antd";
import { LockOutlined, StopOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { profileStore } from "@stores/profileStore/profileStore";
import { authStore } from "@stores/authStore/authStore.js";
import { MenuBar } from "@components/MenuBar/MenuBar";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ProfileHeader } from "./ProfileHeader/ProfileHeader";
import { ProfileGallery } from "./ProfileGallery/ProfileGallery";
import { ProfileStylist } from "./ProfileStylist/ProfileStylist";
import { ProfileInspiration } from "./ProfileInspiration/ProfileInspiration";
import { getRelationship, ProfilSettings } from "./helpers/profileHelpers";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";

import "./Profile.less";

/** Public profile of a user: /profile for your own, /:username for others */
export const Profile: React.FC = observer(() => {
  const params = useParams();
  const { t } = useTranslation();

  useEffect(() => {
    const username = params.username ?? userStore.userName;
    if (username) {
      profileStore.fetchProfileData(username);
    }
    // Refetch when navigating from one profile to another
  }, [params.username, userStore.userName]);

  useEffect(() => {
    if (authStore.hasAccess === false && !authStore.isCheckingAccess) {
      window.location.href = "../";
    }
  }, [authStore.hasAccess]);

  const isMe = userStore.id !== null && userStore.id === profileStore.id;
  const settings = (profileStore.profilSettings ?? {}) as ProfilSettings;
  const isFriend = getRelationship(profileStore.id, userStore).isFriend;
  const isHidden =
    !isMe && Boolean(settings.hideProfilToStrangers) && !isFriend;
  // The user may only accept inspirations and looks from their friends
  const inspirationsFriendsOnly =
    !isMe && Boolean(settings.inspirationsFromFriendsOnly) && !isFriend;
  const looksFriendsOnly =
    !isMe && Boolean(settings.looksFromFriendsOnly) && !isFriend;

  const isBlocked =
    !isMe &&
    (userStore.blockedUsers ?? []).some(
      (user: { id: number | string }) =>
        Number(user.id) === Number(profileStore.id),
    );

  const renderContent = () => {
    if (profileStore.error) {
      return (
        <ErrorState
          error={profileStore.error}
          onRetry={() => {
            const username = params.username ?? userStore.userName;
            if (username) {
              profileStore.fetchProfileData(username);
            }
          }}
        />
      );
    }
    if (profileStore.isLoading) {
      return (
        <div className="profile__state">
          <Spin size="large" />
        </div>
      );
    }
    return (
      <>
        <ProfileHeader isMe={isMe} showNetwork={!isBlocked && !isHidden} />
        {isBlocked ? (
          <div className="profile__state">
            <StopOutlined className="profile__stateIcon" />
            {t("profile.blockedProfile")}
          </div>
        ) : isHidden ? (
          <div className="profile__state">
            <LockOutlined className="profile__stateIcon" />
            {t("profile.privateProfile")}
          </div>
        ) : (
          <div className="profile__layout">
            <div className="profile__content">
              {isMe && (
                <p className="profile__hint">{t("profile.publicOnlyHint")}</p>
              )}
              <ProfileGallery
                // Start again from the first page on another profile
                key={profileStore.id ?? "none"}
                looks={profileStore.looks ?? []}
                items={profileStore.items ?? []}
                isMe={isMe}
                canLike={Boolean(authStore.hasAccess && userStore.id)}
                // The moodboard is only shown to logged-in users
                moodboardOf={
                  authStore.hasAccess && userStore.id
                    ? profileStore.userName
                    : null
                }
                language={(userStore.language ?? "en") as Language}
              />
            </div>
            <aside className="profile__aside">
              <ProfileStylist
                name={profileStore.firstName ?? profileStore.userName ?? ""}
                isMe={isMe}
                friendsOnly={looksFriendsOnly}
              />
              {(isMe || authStore.hasAccess) && (
                <ProfileInspiration
                  // Start again with an empty form on another profile
                  key={profileStore.id ?? "none"}
                  name={profileStore.firstName ?? profileStore.userName ?? ""}
                  userId={profileStore.id}
                  isMe={isMe}
                  friendsOnly={inspirationsFriendsOnly}
                />
              )}
            </aside>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      {!authStore.hasAccess && <MenuBar visitor={true} />}
      <div className="profile__main">
        <div
          className={
            profileStore.isLoading || profileStore.error
              ? "profile profile--centered"
              : "profile"
          }
        >
          {renderContent()}
        </div>
      </div>
    </>
  );
});
