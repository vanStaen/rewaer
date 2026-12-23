import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { observer } from "mobx-react";
import { Button, Tooltip } from "antd";
import {
  LockOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { profileStore } from "@stores/profileStore/profileStore";
import { isFeatureHidden } from "@helpers/features";
import { authStore } from "@stores/authStore/authStore.js";
import { MenuBar } from "@components/MenuBar/MenuBar";
import { ErrorState } from "@components/ErrorState/ErrorState";
import { ProfileHeader } from "./ProfileHeader/ProfileHeader";
import { ElementTab, ProfileGallery } from "./ProfileGallery/ProfileGallery";
import { ProfileStylist } from "./ProfileStylist/ProfileStylist";
import { ProfileInspiration } from "./ProfileInspiration/ProfileInspiration";
import { ProfileSkeleton } from "./ProfileSkeleton/ProfileSkeleton";
import { getRelationship, ProfilSettings } from "./helpers/profileHelpers";
import { Language } from "@pages/Items/ItemDetail/helpers/itemLabels";
import { useRedirectIfLoggedOut } from "@hooks/useRedirectIfLoggedOut";

import "./Profile.less";

/** Remembers whether the side panel (style and inspire) is collapsed */
const ASIDE_COLLAPSED_KEY = "profileAsideCollapsed";

const readAsideCollapsed = (): boolean => {
  try {
    return window.localStorage.getItem(ASIDE_COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
};

/** Public profile of a user: /profile for your own, /user/:username for others */
export const Profile: React.FC = observer(() => {
  const params = useParams();
  const { t } = useTranslation();
  // Hides the side panel so that the gallery gets the whole width
  // (large screens only: on small ones the panel sits under the gallery)
  const [isAsideCollapsed, setIsAsideCollapsed] =
    useState<boolean>(readAsideCollapsed);

  const toggleAside = () => {
    setIsAsideCollapsed((collapsed) => {
      try {
        window.localStorage.setItem(ASIDE_COLLAPSED_KEY, String(!collapsed));
      } catch {
        // Private mode: the choice is simply not remembered
      }
      return !collapsed;
    });
  };

  const loadElements = useCallback(
    (tab: ElementTab, upTo: number) => profileStore.loadElements(tab, upTo),
    [],
  );

  useEffect(() => {
    const username = params.username ?? userStore.userName;
    if (username) {
      profileStore.fetchProfileData(username);
    }
    // Refetch when navigating from one profile to another
  }, [params.username, userStore.userName]);

  useRedirectIfLoggedOut();

  const isMe = userStore.id !== null && userStore.id === profileStore.id;
  // One's own profile leaves out the moodboard once hidden in the settings
  const showMoodboard = !(isMe && isFeatureHidden("moodboard"));
  const settings = (profileStore.profilSettings ?? {}) as ProfilSettings;
  const isFriend = getRelationship(profileStore.id, userStore).isFriend;
  const isHidden =
    !isMe && Boolean(settings.hideProfilToStrangers) && !isFriend;
  // The user may only accept inspirations and looks from their friends
  const inspirationsFriendsOnly =
    !isMe && Boolean(settings.inspirationsFromFriendsOnly) && !isFriend;
  const looksFriendsOnly =
    !isMe && Boolean(settings.looksFromFriendsOnly) && !isFriend;

  // Own setting: the user's friends also see their private looks and items
  const showPrivateToFriends =
    isMe && Boolean(userStore.profilSettings?.showPrivateToFriends);
  // Own setting: the profile only shows the looks with a picture
  const looksWithPictureOnly =
    isMe && Boolean(userStore.profilSettings?.profileLooksWithPictureOnly);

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
        <ProfileSkeleton
          userName={params.username ?? userStore.userName}
          isAsideCollapsed={isAsideCollapsed}
        />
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
          <div
            className={`profile__layout ${
              isAsideCollapsed ? "profile__layout--asideCollapsed" : ""
            }`.trim()}
          >
            <div className="profile__content">
              {isMe && (
                <p className="profile__hint">
                  {t("profile.publicOnlyHint")}
                  {showPrivateToFriends && (
                    <>
                      <br />
                      {t("profile.privateToFriendsHint")}{" "}
                      <Link
                        // Opens the settings on this setting, highlighted
                        to="/editsettings#showPrivateToFriends"
                        className="profile__hintLink"
                      >
                        {t("profile.changeInSettings")}
                      </Link>
                      .
                    </>
                  )}
                  {looksWithPictureOnly && (
                    <>
                      <br />
                      {t("profile.looksWithPictureOnlyHint")}{" "}
                      <Link
                        to="/editsettings#profileLooksWithPictureOnly"
                        className="profile__hintLink"
                      >
                        {t("profile.changeInSettings")}
                      </Link>
                      .
                    </>
                  )}
                </p>
              )}
              <ProfileGallery
                // Start again from the first page on another profile
                key={profileStore.id ?? "none"}
                looks={profileStore.looks ?? []}
                items={profileStore.items ?? []}
                looksCount={profileStore.looksCount}
                itemsCount={profileStore.itemsCount}
                onLoadElements={loadElements}
                elementsError={profileStore.elementsError}
                isMe={isMe}
                canLike={Boolean(authStore.hasAccess && userStore.id)}
                // The moodboard is only shown to logged-in users
                moodboardOf={
                  authStore.hasAccess && userStore.id && showMoodboard
                    ? profileStore.userName
                    : null
                }
                language={(userStore.language ?? "en") as Language}
                // The full pages of another user need to be logged in
                fullPageOf={
                  authStore.hasAccess && userStore.id
                    ? profileStore.userName
                    : null
                }
                owner={
                  profileStore.userName
                    ? {
                        id: profileStore.id,
                        userName: profileStore.userName,
                        avatar: profileStore.avatar,
                      }
                    : null
                }
                toolbarExtra={
                  <Tooltip
                    title={
                      isAsideCollapsed
                        ? t("profile.expandSidePanel")
                        : t("profile.collapseSidePanel")
                    }
                  >
                    <Button
                      className="profile__asideToggle"
                      type="text"
                      // The panel is on the right: the arrow points to where
                      // it goes (out to the right) or comes from (back in)
                      icon={
                        isAsideCollapsed ? (
                          <MenuFoldOutlined />
                        ) : (
                          <MenuUnfoldOutlined />
                        )
                      }
                      onClick={toggleAside}
                      aria-label={
                        isAsideCollapsed
                          ? t("profile.expandSidePanel")
                          : t("profile.collapseSidePanel")
                      }
                      aria-expanded={!isAsideCollapsed}
                      aria-controls="profile-aside"
                      data-testid="profile-aside-toggle"
                    />
                  </Tooltip>
                }
              />
            </div>
            {/* visibility: hidden hides the collapsed panel from everyone */}
            <aside id="profile-aside" className="profile__aside">
              <div className="profile__asideInner">
                <ProfileStylist
                  // Start again on another profile (a key of its own: the
                  // inspiration card next to it is keyed by the id too)
                  key={`stylist-${profileStore.id ?? "none"}`}
                  name={profileStore.firstName ?? profileStore.userName ?? ""}
                  userName={profileStore.userName}
                  isMe={isMe}
                  friendsOnly={looksFriendsOnly}
                  canStyle={Boolean(authStore.hasAccess && userStore.id)}
                />
                {(isMe || authStore.hasAccess) && showMoodboard && (
                  <ProfileInspiration
                    // Start again with an empty form on another profile
                    key={profileStore.id ?? "none"}
                    name={profileStore.firstName ?? profileStore.userName ?? ""}
                    userId={profileStore.id}
                    isMe={isMe}
                    friendsOnly={inspirationsFriendsOnly}
                  />
                )}
              </div>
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
            profileStore.error ? "profile profile--centered" : "profile"
          }
        >
          {renderContent()}
        </div>
      </div>
    </>
  );
});
