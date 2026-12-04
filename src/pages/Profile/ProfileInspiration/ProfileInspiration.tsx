import React from "react";
import { Button, Input, Tag } from "antd";
import { BulbOutlined, LinkOutlined, PictureOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";

import "./ProfileInspiration.less";

interface ProfileInspirationProps {
  /** Name of the visited user, shown in the copy */
  name: string;
  /** On one's own profile, show the inspirations sent by visitors instead */
  isMe?: boolean;
}

/**
 * Placeholder for the upcoming feature letting visitors send the visited user
 * an inspiration: a link to, or a picture of, a look. On one's own profile,
 * it becomes the place where the inspirations sent by visitors will be listed.
 */
export const ProfileInspiration: React.FC<ProfileInspirationProps> = ({
  name,
  isMe = false,
}) => {
  const { t } = useTranslation();

  return (
    <DetailCard
      className="profileInspiration"
      title={
        <span className="profileInspiration__title">
          <BulbOutlined
            className="profileInspiration__icon"
            aria-hidden="true"
          />
          {isMe
            ? t("profile.inspiredForYou")
            : t("profile.inspireThem", { name })}
          <Tag className="profileInspiration__tag">
            {t("profile.comingSoon")}
          </Tag>
        </span>
      }
    >
      <p className="profileInspiration__text">
        {isMe
          ? t("profile.inspiredForYouDescription")
          : t("profile.inspireThemDescription", { name })}
      </p>
      {isMe ? (
        <>
          <div className="profileInspiration__received" aria-hidden="true">
            <span>
              <LinkOutlined />
            </span>
            <span>
              <PictureOutlined />
            </span>
          </div>
          <p className="profileInspiration__empty">
            {t("profile.noInspirations")}
          </p>
        </>
      ) : (
        <>
          <Input
            className="profileInspiration__link"
            prefix={<LinkOutlined aria-hidden="true" />}
            placeholder={t("profile.inspirationLinkPlaceholder")}
            aria-label={t("profile.inspirationLinkPlaceholder")}
            disabled
          />
          <div className="profileInspiration__picture" aria-hidden="true">
            <PictureOutlined className="profileInspiration__pictureIcon" />
            <span>{t("profile.inspirationPicture")}</span>
          </div>
          <Button type="primary" block disabled>
            {t("profile.sendInspiration", { name })}
          </Button>
        </>
      )}
    </DetailCard>
  );
};
