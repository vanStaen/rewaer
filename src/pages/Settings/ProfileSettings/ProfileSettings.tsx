import React from "react";
import { Switch } from "antd";
import { observer } from "mobx-react";
import {
  BulbOutlined,
  ClockCircleOutlined,
  EyeInvisibleOutlined,
  IdcardOutlined,
  PictureOutlined,
  SearchOutlined,
  SkinOutlined,
  TeamOutlined,
  UsergroupAddOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { userStore } from "@stores/userStore/userStore.js";
import { DetailCard } from "@pages/Items/ItemDetail/components/DetailCard/DetailCard";
import { SettingRow } from "../components/SettingRow/SettingRow";
import { ProfilSettingKey, setProfilSetting } from "../actions/toggleSetting";

const PRIVACY_SETTINGS: {
  key: ProfilSettingKey;
  label: string;
  icon: React.ReactNode;
}[] = [
  {
    key: "showLastSeenOnline",
    label: "profile.settingShowLastOnline",
    icon: <ClockCircleOutlined />,
  },
  {
    key: "showLastName",
    label: "profile.settingShowLastName",
    icon: <IdcardOutlined />,
  },
  {
    key: "hideProfilToStrangers",
    label: "profile.settingHideAccount",
    icon: <EyeInvisibleOutlined />,
  },
  {
    key: "hideLooksToStrangers",
    label: "profile.hideLooksToStrangers",
    icon: <SearchOutlined />,
  },
  {
    key: "hideItemsToStrangers",
    label: "profile.hideItemsToStrangers",
    icon: <SkinOutlined />,
  },
  {
    key: "showPrivateToFriends",
    label: "profile.showPrivateToFriends",
    icon: <TeamOutlined />,
  },
  {
    key: "inspirationsFromFriendsOnly",
    label: "profile.inspirationsFromFriendsOnly",
    icon: <BulbOutlined />,
  },
  {
    key: "looksFromFriendsOnly",
    label: "profile.looksFromFriendsOnly",
    icon: <UsergroupAddOutlined />,
  },
  {
    key: "profileLooksWithPictureOnly",
    label: "profile.profileLooksWithPictureOnly",
    icon: <PictureOutlined />,
  },
];

export const ProfileSettings: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <DetailCard
      title={t("settings.privacy")}
      description={t("settings.privacyDescription")}
    >
      {PRIVACY_SETTINGS.map(({ key, label, icon }) => (
        <SettingRow key={key} id={key} icon={icon} label={t(label)}>
          <Switch
            aria-label={t(label)}
            checked={Boolean(userStore.profilSettings[key])}
            onChange={(checked) => setProfilSetting(key, checked)}
          />
        </SettingRow>
      ))}
    </DetailCard>
  );
});
