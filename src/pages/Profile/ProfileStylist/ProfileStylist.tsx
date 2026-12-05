import React from "react";
import { Button, Tag } from "antd";
import { SkinOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";

import "./ProfileStylist.less";

interface ProfileStylistProps {
  /** Name of the visited user, shown in the copy */
  name: string;
  /** On one's own profile, show the looks suggested by visitors instead */
  isMe?: boolean;
  /** The visited user only accepts looks from friends, and the visitor isn't one */
  friendsOnly?: boolean;
}

/**
 * Placeholder for the upcoming feature letting visitors put together a look
 * for the visited user, out of that user's items. On one's own profile, it
 * becomes the place where the looks suggested by visitors will be listed.
 */
export const ProfileStylist: React.FC<ProfileStylistProps> = ({
  name,
  isMe = false,
  friendsOnly = false,
}) => {
  const { t } = useTranslation();

  return (
    <DetailCard
      className="profileStylist"
      title={
        <span className="profileStylist__title">
          <SkinOutlined className="profileStylist__icon" aria-hidden="true" />
          {isMe ? t("profile.styledForYou") : t("profile.styleThem", { name })}
          <Tag className="profileStylist__tag">{t("profile.comingSoon")}</Tag>
        </span>
      }
    >
      <p className="profileStylist__text">
        {isMe
          ? t("profile.styledForYouDescription")
          : t("profile.styleThemDescription", { name })}
      </p>
      <div className="profileStylist__preview" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      {isMe ? (
        <p className="profileStylist__empty">{t("profile.noSuggestedLooks")}</p>
      ) : friendsOnly ? (
        <p className="profileStylist__empty">
          {t("profile.looksFriendsOnly", { name })}
        </p>
      ) : (
        <Button type="primary" block disabled>
          {t("profile.createLookFor", { name })}
        </Button>
      )}
    </DetailCard>
  );
};
