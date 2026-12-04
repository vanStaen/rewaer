import React from "react";
import { Button, Input, Tag } from "antd";
import { BulbOutlined, LinkOutlined, PictureOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";

import "./ProfileInspiration.less";

interface ProfileInspirationProps {
  /** Name of the visited user, shown in the copy */
  name: string;
}

/**
 * Placeholder for the upcoming feature letting visitors send the visited user
 * an inspiration: a link to, or a picture of, a look.
 */
export const ProfileInspiration: React.FC<ProfileInspirationProps> = ({
  name,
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
          {t("profile.inspireThem", { name })}
          <Tag className="profileInspiration__tag">
            {t("profile.comingSoon")}
          </Tag>
        </span>
      }
    >
      <p className="profileInspiration__text">
        {t("profile.inspireThemDescription", { name })}
      </p>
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
    </DetailCard>
  );
};
