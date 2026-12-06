import React from "react";
import { Switch } from "antd";
import { observer } from "mobx-react";
import {
  BulbOutlined,
  ClockCircleOutlined,
  EyeInvisibleOutlined,
  IdcardOutlined,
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
  /** The setting is explained in a tooltip (settings.tooltips.<key>) */
  hasTooltip?: boolean;
}[] = [
  {
    key: "showLastSeenOnline",
    label: "profile.settingShowLastOnline",
    icon: <ClockCircleOutlined />,
    hasTooltip: true,
  },
  {
    key: "showLastName",
    label: "profile.settingShowLastName",
    icon: <IdcardOutlined />,
    hasTooltip: true,
  },
  {
    key: "hideProfilToStrangers",
    label: "profile.settingHideAccount",
    icon: <EyeInvisibleOutlined />,
    hasTooltip: true,
  },
  {
    key: "hideLooksToStrangers",
    label: "profile.hideLooksToStrangers",
    icon: <SearchOutlined />,
    hasTooltip: true,
  },
  {
    key: "hideItemsToStrangers",
    label: "profile.hideItemsToStrangers",
    icon: <SkinOutlined />,
    hasTooltip: true,
  },
  {
    key: "showPrivateToFriends",
    label: "profile.showPrivateToFriends",
    icon: <TeamOutlined />,
    hasTooltip: true,
  },
  {
    key: "inspirationsFromFriendsOnly",
    label: "profile.inspirationsFromFriendsOnly",
    icon: <BulbOutlined />,
    hasTooltip: true,
  },
  {
    key: "looksFromFriendsOnly",
    label: "profile.looksFromFriendsOnly",
    icon: <UsergroupAddOutlined />,
    hasTooltip: true,
  },
];

export const ProfileSettings: React.FC = observer(() => {
  const { t } = useTranslation();

  return (
    <DetailCard
      title={t("settings.privacy")}
      description={t("settings.privacyDescription")}
    >
      {PRIVACY_SETTINGS.map(({ key, label, icon, hasTooltip }) => (
        <SettingRow
          key={key}
          id={key}
          icon={icon}
          label={t(label)}
          tooltip={hasTooltip ? t(`settings.tooltips.${key}`) : undefined}
          tooltipLabel={t("settings.help")}
        >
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
