import React from "react";
import { Button, Tag } from "antd";
import { SkinOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";

import "./ProfileStylist.less";

interface ProfileStylistProps {
  /** Name of the visited user, shown in the copy */
  name: string;
}

/**
 * Placeholder for the upcoming feature letting visitors put together a look
 * for the visited user, out of that user's items.
 */
export const ProfileStylist: React.FC<ProfileStylistProps> = ({ name }) => {
  const { t } = useTranslation();

  return (
    <DetailCard
      className="profileStylist"
      title={
        <span className="profileStylist__title">
          <SkinOutlined className="profileStylist__icon" aria-hidden="true" />
          {t("profile.styleThem", { name })}
          <Tag className="profileStylist__tag">{t("profile.comingSoon")}</Tag>
        </span>
      }
    >
      <p className="profileStylist__text">
        {t("profile.styleThemDescription", { name })}
      </p>
      <div className="profileStylist__preview" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <Button type="primary" block disabled>
        {t("profile.createLookFor", { name })}
      </Button>
    </DetailCard>
  );
};
