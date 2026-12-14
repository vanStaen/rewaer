import React from "react";
import { useTranslation } from "react-i18next";

import "@pages/Profile/ProfileGallery/ProfileGallery.less";
import "../ProfileHeader/ProfileHeader.less";
import "../Avatar/Avatar.less";
import "./ProfileSkeleton.less";

/** Number of placeholder cards: a first page of the gallery */
const CARD_COUNT = 8;

interface ProfileSkeletonProps {
  /** User name of the profile being loaded, shown at once when known */
  userName?: string | null;
  /** Same layout as the profile: without the side panel */
  isAsideCollapsed?: boolean;
}

const Block: React.FC<{ className?: string }> = ({ className = "" }) => (
  <span className={`profileSkeleton__block ${className}`.trim()} />
);

/**
 * Placeholder of the profile while it loads, laid out as the profile is: the
 * page does not jump when the profile shows up.
 */
export const ProfileSkeleton: React.FC<ProfileSkeletonProps> = ({
  userName,
  isAsideCollapsed = false,
}) => {
  const { t } = useTranslation();

  return (
    <div
      className="profileSkeleton"
      aria-busy="true"
      aria-label={t("profile.loading")}
      data-testid="profile-skeleton"
    >
      <header className="profileHeader">
        <div className="avatar__container">
          <div className="avatar__avatar profileSkeleton__avatar" />
        </div>
        <div className="profileHeader__info">
          <Block className="profileSkeleton__name" />
          {userName ? (
            <span className="profileHeader__userName">@{userName}</span>
          ) : (
            <Block className="profileSkeleton__line" />
          )}
          <Block className="profileSkeleton__line profileSkeleton__line--wide" />
        </div>
      </header>
      <div
        className={`profile__layout ${
          isAsideCollapsed ? "profile__layout--asideCollapsed" : ""
        }`.trim()}
      >
        <div className="profile__content">
          <div className="profileGallery">
            <div className="profileGallery__toolbar">
              <Block className="profileSkeleton__tabs" />
            </div>
            <div className="profileGallery__grid">
              {Array.from({ length: CARD_COUNT }, (_, index) => (
                <div key={index} className="profileGallery__card">
                  <div className="profileGallery__picture profileSkeleton__picture" />
                  <div className="profileGallery__cardBody">
                    <Block className="profileSkeleton__line" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <aside className="profile__aside">
          <Block className="profileSkeleton__panel" />
        </aside>
      </div>
    </div>
  );
};
